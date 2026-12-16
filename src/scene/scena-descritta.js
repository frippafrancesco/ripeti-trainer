// Motore delle scene descritte: un esercizio è una descrizione fatta solo di dati
// (pose chiave del manichino comune + attrezzi della libreria, vedi descrizioni/LEGGIMI.md)
// e qui diventa una scena con la stessa resa delle tre fatte a mano (stesso manichino, luce, ombre, bollini).
// Tra una posa e l'altra si interpolano i dati della posa (punti, direzioni, angoli), poi si ricostruisce
// il corpo: così braccia e gambe hanno sempre la loro lunghezza e un appoggio dichiarato fermo resta fermo.
// Puro: niente DOM.

import {
  add, sub, mul, dot, len, nrm, cross, mix, UP, X, RAD, camera, costruttore, manichino, MISURE,
} from './scena-base.js';
import { TIPI, PARTI_ATTREZZO, validaAttrezzo, completaAttrezzo, disegnaAttrezzo, vettore } from './attrezzi.js';
import { MUSCOLI, callbackMuscoli } from './muscoli.js';

const finito = (n) => typeof n === 'number' && Number.isFinite(n);
const oggetto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const LATI = { sinistro: 1, destro: -1 };
const LATO_DI = { 1: 'sinistro', '-1': 'destro' };

// Misure fisse del manichino (cm), le stesse delle scene fatte a mano.
export const CORPO = {
  omero: MISURE.omero, avambraccio: MISURE.avambraccio, polso: MISURE.polso,
  coscia: MISURE.coscia, tibia: MISURE.gamba, caviglia: MISURE.caviglia,
  spalla: { x: 18, su: 44, avanti: -2 }, anca: { x: 9.5, su: -1, avanti: 3 },
  busto: 44, // dal bacino alla linea delle spalle
};

// ---------- Formato della descrizione ----------

const CAMPI_DESCRIZIONE = ['id', 'fasi', 'miniatura', 'camera', 'pose', 'attrezzi', 'parti', 'muscoli', 'fermi', 'tenuta', 'perche', 'voce', 'nota'];
const CAMPI_POSA = ['t', 'bacino', 'spalle', 'busto', 'testa', 'braccia', 'gambe', 'nota'];
const CAMPI_BRACCIO = { fk: ['omero', 'avambraccio'], ik: ['mano', 'gomito'], comuni: ['presa'] };
const CAMPI_GAMBA = { fk: ['coscia', 'tibia'], ik: ['caviglia', 'ginocchio'], comuni: ['piede', 'punta', 'suola', 'tallone'] };
export const PUNTI_CORPO = ['testa', 'sguardo', 'spalla', 'gomito', 'mano', 'anca', 'ginocchio', 'caviglia', 'piede', 'tallone', 'bacino', 'glutei', 'schiena', 'scapole', 'petto', 'addome'];
export const FERMI = ['piedi', 'mani', 'ginocchia', 'gomiti', 'bacino', 'spalle'];
// Direzioni (si interpolano girando, restano lunghe 1) e punti (si interpolano in linea retta).
const DIREZIONI = new Set(['omero', 'avambraccio', 'coscia', 'tibia', 'gomito', 'ginocchio', 'presa', 'punta', 'suola']);

class ErroreDescrizione extends Error {}
const errore = (id, msg) => new ErroreDescrizione(`Descrizione «${id}»: ${msg}`);

function controllaVettore(v, dove, id, ammesso = 'v3') {
  if (vettore(v, 3)) return;
  if (ammesso === 'v3-o-busto' && oggetto(v) && Object.keys(v).length === 1 && vettore(v.busto, 3)) return;
  const forma = ammesso === 'v3-o-busto' ? '[x, y, z] oppure { busto: [x, su, avanti] }' : '[x, y, z] con tre numeri';
  throw errore(id, `${dove} deve essere ${forma}`);
}

// Un arto per lato: { sinistro: {...}, destro: {...} } oppure un solo oggetto uguale per i due lati.
function controllaArto(arto, dove, id, campi) {
  if (!oggetto(arto)) throw errore(id, `${dove} deve essere un oggetto`);
  const perLato = 'sinistro' in arto || 'destro' in arto;
  const lati = perLato ? arto : { sinistro: arto, destro: arto };
  if (perLato) for (const k of Object.keys(arto)) if (!(k in LATI)) throw errore(id, `${dove}: con i lati separati si scrivono solo «sinistro» e «destro», non «${k}»`);
  const ammessi = [...campi.fk, ...campi.ik, ...campi.comuni];
  for (const [nome, l] of Object.entries(lati)) {
    if (!oggetto(l)) throw errore(id, `${dove}.${nome} deve essere un oggetto`);
    for (const [k, v] of Object.entries(l)) {
      if (ammessi.indexOf(k) < 0) throw errore(id, `${dove}${perLato ? '.' + nome : ''}: campo sconosciuto «${k}»; i campi ammessi sono: ${ammessi.join(', ')}`);
      const qui = `${dove}${perLato ? '.' + nome : ''}.${k}`;
      if (k === 'mano' || k === 'caviglia') controllaVettore(v, qui, id, 'v3-o-busto');
      else if (k === 'tallone') { if (!finito(v) || v < -45 || v > 70) throw errore(id, `${qui} deve essere un numero di gradi tra -45 e 70`); }
      else if (k === 'piede') { if (v !== 'terra' && v !== 'libero') throw errore(id, `${qui} deve essere "terra" oppure "libero"`); }
      else {
        controllaVettore(v, qui, id);
        if (len(v) < 1e-6) throw errore(id, `${qui} è una direzione e non può essere [0, 0, 0]`);
      }
    }
    if (campi.fk.some((k) => k in l) && campi.ik.some((k) => k in l)) {
      throw errore(id, `${dove}${perLato ? '.' + nome : ''}: scegli un modo solo, o ${campi.fk.join(' + ')} (direzioni) o ${campi.ik[0]} (punto da raggiungere)`);
    }
  }
}

function modoArto(l, campi) {
  if (campi.fk.some((k) => k in l)) return 'fk';
  if (campi.ik[0] in l) return 'ik';
  return null;
}

// Specchia la x di un vettore: nelle pose la x è «verso l'esterno del proprio lato».
const specchia = (v, s) => [v[0] * s, v[1], v[2]];
function specchiaCampo(k, v, s) {
  if (k === 'tallone' || k === 'piede') return v;
  if (oggetto(v)) return { busto: specchia(v.busto, s) };
  return specchia(v, s);
}

// Porta un arto della posa nella forma per lato, con le x già col segno del mondo.
function perLato(arto) {
  const fuori = {};
  for (const [nome, s] of Object.entries(LATI)) {
    const l = 'sinistro' in arto || 'destro' in arto ? arto[nome] : arto;
    if (!l) continue;
    const o = {};
    for (const [k, v] of Object.entries(l)) o[k] = specchiaCampo(k, v, s);
    fuori[nome] = o;
  }
  return fuori;
}

function bustoDi(b, dove, id) {
  if (finito(b)) return { avanti: b, fianco: 0 };
  if (oggetto(b)) {
    for (const k of Object.keys(b)) if (k !== 'avanti' && k !== 'fianco') throw errore(id, `${dove}: campo sconosciuto «${k}» (ammessi: avanti, fianco)`);
    const avanti = b.avanti === undefined ? 0 : b.avanti, fianco = b.fianco === undefined ? 0 : b.fianco;
    if (!finito(avanti) || !finito(fianco)) throw errore(id, `${dove}: avanti e fianco devono essere numeri (gradi)`);
    return { avanti, fianco };
  }
  throw errore(id, `${dove} deve essere un numero di gradi (in avanti) oppure { avanti, fianco }`);
}

// Controlla la descrizione e la completa: ogni posa con tutti i campi (quelli che mancano vengono dalla posa prima).
// Lancia un errore chiaro alla prima cosa che non va.
export function normalizza(d) {
  const id = d && typeof d.id === 'string' ? d.id : '?';
  if (!oggetto(d)) throw errore(id, 'deve essere un oggetto');
  for (const k of Object.keys(d)) if (CAMPI_DESCRIZIONE.indexOf(k) < 0) throw errore(id, `campo sconosciuto «${k}»; i campi sono: ${CAMPI_DESCRIZIONE.join(', ')}`);
  if (typeof d.id !== 'string' || !/^[a-z0-9-]+$/.test(d.id)) throw errore(id, '«id» deve essere l\'id del catalogo, in minuscolo con i trattini');
  if (!Array.isArray(d.fasi) || d.fasi.length !== 2 || !d.fasi.every((x) => typeof x === 'string' && x.trim())) throw errore(id, '«fasi» deve essere un elenco di due parole, per esempio ["Scendi piano", "Risali"]');
  if (!finito(d.miniatura) || d.miniatura < 0 || d.miniatura > 1) throw errore(id, '«miniatura» deve essere un numero tra 0 e 1');
  for (const k of ['perche', 'voce']) if (typeof d[k] !== 'string' || d[k].trim().length < 10) throw errore(id, `«${k}» deve essere una frase`);
  if (!oggetto(d.camera)) throw errore(id, '«camera» deve essere { yaw, pitch }');
  for (const k of Object.keys(d.camera)) if (['yaw', 'pitch', 'distanza'].indexOf(k) < 0) throw errore(id, `camera: campo sconosciuto «${k}» (ammessi: yaw, pitch, distanza)`);
  if (!finito(d.camera.yaw) || !finito(d.camera.pitch) || d.camera.pitch < -30 || d.camera.pitch > 70) throw errore(id, 'camera: yaw e pitch devono essere numeri (pitch tra -30 e 70)');
  if (d.camera.distanza !== undefined && !(finito(d.camera.distanza) && d.camera.distanza >= 300)) throw errore(id, 'camera.distanza deve essere un numero di almeno 300');
  if (d.tenuta !== undefined && !(oggetto(d.tenuta) && Object.keys(d.tenuta).every((k) => k === 'respiro') && finito(d.tenuta.respiro) && d.tenuta.respiro >= 0 && d.tenuta.respiro <= 3)) {
    throw errore(id, '«tenuta» deve essere { respiro: cm } con un numero tra 0 e 3');
  }
  const muscoli = d.muscoli === undefined ? [] : d.muscoli;
  if (!Array.isArray(muscoli) || !muscoli.every((m) => MUSCOLI.indexOf(m) >= 0)) throw errore(id, `«muscoli» deve essere un elenco preso da: ${MUSCOLI.join(', ')}`);
  const fermi = d.fermi === undefined ? [] : d.fermi;
  if (!Array.isArray(fermi) || !fermi.every((m) => FERMI.indexOf(m) >= 0)) throw errore(id, `«fermi» deve essere un elenco preso da: ${FERMI.join(', ')}`);

  // Attrezzi
  const attrezzi = d.attrezzi === undefined ? [] : d.attrezzi;
  if (!Array.isArray(attrezzi)) throw errore(id, '«attrezzi» deve essere un elenco');
  const idAttrezzi = new Map();
  attrezzi.forEach((a, i) => {
    const e = validaAttrezzo(a, `attrezzi[${i}]`);
    if (e.length) throw errore(id, e[0]);
    if (a.id) {
      if (idAttrezzi.has(a.id)) throw errore(id, `attrezzi[${i}]: l'id «${a.id}» è già usato`);
      idAttrezzi.set(a.id, a.tipo);
    }
  });

  // Pose
  if (!Array.isArray(d.pose) || d.pose.length < 2) throw errore(id, '«pose» deve avere almeno due pose (t: 0 e t: 1)');
  const pose = [];
  let prima = null;
  d.pose.forEach((p, i) => {
    const dove = `pose[${i}]`;
    if (!oggetto(p)) throw errore(id, `${dove} deve essere un oggetto`);
    for (const k of Object.keys(p)) if (CAMPI_POSA.indexOf(k) < 0) throw errore(id, `${dove}: campo sconosciuto «${k}»; i campi sono: ${CAMPI_POSA.join(', ')}`);
    if (!finito(p.t) || p.t < 0 || p.t > 1) throw errore(id, `${dove}.t deve essere un numero tra 0 e 1`);
    if (i === 0 && p.t !== 0) throw errore(id, 'la prima posa deve avere t: 0');
    if (i === d.pose.length - 1 && p.t !== 1) throw errore(id, 'l\'ultima posa deve avere t: 1');
    if (prima && !(p.t > prima.t)) throw errore(id, `${dove}.t deve essere più grande di quello della posa prima`);
    if ('bacino' in p && 'spalle' in p) throw errore(id, `${dove}: scrivi «bacino» oppure «spalle», non tutti e due`);
    if (i === 0) {
      for (const k of ['busto', 'braccia', 'gambe']) if (p[k] === undefined) throw errore(id, `${dove}: nella prima posa serve «${k}»`);
      if (!('bacino' in p) && !('spalle' in p)) throw errore(id, `${dove}: nella prima posa serve «bacino» oppure «spalle»`);
    }
    for (const k of ['bacino', 'spalle']) if (k in p) controllaVettore(p[k], `${dove}.${k}`, id);
    if (prima && (('bacino' in p && prima.radice !== 'bacino') || ('spalle' in p && prima.radice !== 'spalle'))) {
      throw errore(id, `${dove}: tutte le pose devono usare lo stesso punto fermo del corpo (${prima.radice})`);
    }
    if (p.testa !== undefined && !(finito(p.testa) && p.testa >= -60 && p.testa <= 60)) throw errore(id, `${dove}.testa deve essere un numero di gradi tra -60 e 60`);
    if (p.braccia !== undefined) controllaArto(p.braccia, `${dove}.braccia`, id, CAMPI_BRACCIO);
    if (p.gambe !== undefined) controllaArto(p.gambe, `${dove}.gambe`, id, CAMPI_GAMBA);

    const n = prima ? JSON.parse(JSON.stringify(prima)) : { radice: 'bacino' in p ? 'bacino' : 'spalle', testa: 0, braccia: {}, gambe: {} };
    n.t = p.t;
    if ('bacino' in p) n.punto = p.bacino;
    if ('spalle' in p) n.punto = p.spalle;
    if (p.busto !== undefined) n.busto = bustoDi(p.busto, `${dove}.busto`, id);
    if (p.testa !== undefined) n.testa = p.testa;
    for (const [k, campi] of [['braccia', CAMPI_BRACCIO], ['gambe', CAMPI_GAMBA]]) {
      if (p[k] === undefined) continue;
      const nuovo = perLato(p[k]);
      for (const lato of Object.keys(LATI)) {
        const l = nuovo[lato];
        if (!l) continue;
        const vecchio = n[k][lato] || {};
        const modoNuovo = modoArto(l, campi);
        const modoVecchio = modoArto(vecchio, campi);
        // Si aggiornano solo i campi scritti; il modo (direzioni o punto) resta lo stesso in tutte le pose.
        if (modoNuovo && modoVecchio && modoNuovo !== modoVecchio) {
          throw errore(id, `${dove}.${k}: il lato ${lato} cambia modo (da ${modoVecchio === 'fk' ? 'direzioni' : 'punto'} a ${modoNuovo === 'fk' ? 'direzioni' : 'punto'}); usa lo stesso modo in tutte le pose`);
        }
        n[k][lato] = { ...vecchio, ...l };
      }
    }
    for (const [k, campi] of [['braccia', CAMPI_BRACCIO], ['gambe', CAMPI_GAMBA]]) {
      for (const lato of Object.keys(LATI)) {
        const l = n[k][lato];
        if (!l || !modoArto(l, campi)) throw errore(id, `${dove}.${k}: al lato ${lato} manca ${campi.fk.join(' + ')} oppure ${campi.ik[0]}`);
        if (modoArto(l, campi) === 'fk' && !campi.fk.every((c) => c in l)) throw errore(id, `${dove}.${k}: al lato ${lato} servono sia ${campi.fk[0]} sia ${campi.fk[1]}`);
        for (const c of ['mano', 'caviglia']) {
          if (prima && prima[k][lato] && c in l && c in prima[k][lato] && oggetto(l[c]) !== oggetto(prima[k][lato][c])) {
            throw errore(id, `${dove}.${k}.${lato}.${c}: tutte le pose devono usare la stessa forma (nel mondo oppure { busto: … })`);
          }
        }
        if (prima && prima[k][lato] && ('piede' in l || 'piede' in prima[k][lato]) && (l.piede || 'terra') !== (prima[k][lato].piede || 'terra')) {
          throw errore(id, `${dove}.${k}.${lato}.piede: deve restare uguale in tutte le pose`);
        }
      }
    }
    pose.push(n);
    prima = n;
  });

  // Direzioni quasi opposte tra due pose: il giro è ambiguo, serve una posa in mezzo.
  for (let i = 1; i < pose.length; i++) {
    for (const k of ['braccia', 'gambe']) {
      for (const lato of Object.keys(LATI)) {
        for (const [c, v] of Object.entries(pose[i][k][lato])) {
          const w = pose[i - 1][k][lato][c];
          if (DIREZIONI.has(c) && w && dot(nrm(v), nrm(w)) < -0.9) {
            throw errore(id, `pose[${i}].${k}.${lato}.${c} gira di quasi 180 gradi rispetto alla posa prima: aggiungi una posa in mezzo`);
          }
        }
      }
    }
  }

  // Parti numerate (bollini)
  const parti = d.parti === undefined ? [] : d.parti;
  if (!Array.isArray(parti)) throw errore(id, '«parti» deve essere un elenco');
  const chiavi = new Set();
  parti.forEach((p, i) => {
    const dove = `parti[${i}]`;
    if (!oggetto(p)) throw errore(id, `${dove} deve essere un oggetto`);
    for (const k of Object.keys(p)) if (['chiave', 'nome', 'cosa', 'punto', 'colonna'].indexOf(k) < 0) throw errore(id, `${dove}: campo sconosciuto «${k}» (ammessi: chiave, nome, cosa, punto, colonna)`);
    if (typeof p.chiave !== 'string' || !p.chiave) throw errore(id, `${dove}.chiave deve essere un nome`);
    if (chiavi.has(p.chiave)) throw errore(id, `${dove}.chiave «${p.chiave}» è ripetuta`);
    chiavi.add(p.chiave);
    if (typeof p.nome !== 'string' || !p.nome.trim() || typeof p.cosa !== 'string' || !p.cosa.trim()) throw errore(id, `${dove}: servono «nome» e «cosa» (due testi)`);
    if (p.colonna !== undefined && p.colonna !== 'sinistra' && p.colonna !== 'destra') throw errore(id, `${dove}.colonna deve essere "sinistra" o "destra"`);
    controllaPunto(p.punto, `${dove}.punto`, id, idAttrezzi);
  });

  return {
    id: d.id, fasi: d.fasi, miniatura: d.miniatura, camera: { ...d.camera }, muscoli, fermi,
    tenuta: d.tenuta || null, pose, attrezzi: attrezzi.map(completaAttrezzo), parti,
  };
}

function controllaPunto(r, dove, id, idAttrezzi) {
  if (typeof r === 'string') {
    if (PUNTI_CORPO.indexOf(r) >= 0) return;
    throw errore(id, `${dove}: «${r}» non è un punto del corpo; i punti sono: ${PUNTI_CORPO.join(', ')}`);
  }
  if (vettore(r, 3)) return;
  if (!oggetto(r)) throw errore(id, `${dove} deve essere un punto del corpo, { corpo, lato, sposta }, { attrezzo, parte } oppure [x, y, z]`);
  for (const k of Object.keys(r)) if (['corpo', 'lato', 'sposta', 'attrezzo', 'parte'].indexOf(k) < 0) throw errore(id, `${dove}: campo sconosciuto «${k}»`);
  if (r.sposta !== undefined) controllaVettore(r.sposta, `${dove}.sposta`, id);
  if (r.corpo !== undefined) {
    if (PUNTI_CORPO.indexOf(r.corpo) < 0) throw errore(id, `${dove}.corpo: «${r.corpo}» non è un punto del corpo; i punti sono: ${PUNTI_CORPO.join(', ')}`);
    if (r.lato !== undefined && r.lato !== 'vicino' && r.lato !== 'lontano') throw errore(id, `${dove}.lato deve essere "vicino" o "lontano"`);
    return;
  }
  if (r.attrezzo !== undefined) {
    if (!idAttrezzi.has(r.attrezzo)) throw errore(id, `${dove}.attrezzo: nessun attrezzo ha id «${r.attrezzo}»`);
    const parti = PARTI_ATTREZZO[idAttrezzi.get(r.attrezzo)];
    if (r.parte !== undefined && parti.indexOf(r.parte) < 0) throw errore(id, `${dove}.parte: per ${idAttrezzi.get(r.attrezzo)} si può scegliere ${parti.join(', ')}`);
    return;
  }
  throw errore(id, `${dove}: serve «corpo» oppure «attrezzo»`);
}

const cache = new WeakMap();
// Descrizione completata, calcolata una volta sola per oggetto.
export function completa(d) {
  if (cache.has(d)) return cache.get(d);
  const n = normalizza(d);
  cache.set(d, n);
  return n;
}

// Lancia un errore se la descrizione non va; restituisce true se va.
export function valida(d) {
  completa(d);
  return true;
}

// ---------- Interpolazione ----------

const lerp = (a, b, t) => a + (b - a) * t;
function interpolaCampo(c, a, b, t) {
  if (typeof a === 'number') return lerp(a, b, t);
  if (typeof a === 'string') return a;
  if (oggetto(a)) return { busto: mix(a.busto, b.busto, t) };
  if (DIREZIONI.has(c)) return nrm(mix(nrm(a), nrm(b), t));
  return mix(a, b, t);
}
function interpolaArto(a, b, t) {
  const o = {};
  for (const c of Object.keys(a)) o[c] = c in b ? interpolaCampo(c, a[c], b[c], t) : a[c];
  // Un campo che compare solo nella posa dopo: il tallone parte da 0 gradi, gli altri valgono da subito.
  for (const c of Object.keys(b)) if (!(c in a)) o[c] = c === 'tallone' ? lerp(0, b[c], t) : b[c];
  return o;
}

// I dati della posa al tempo d (0..1), interpolati tra le due pose chiave più vicine.
export function posaChiave(n, d) {
  const x = Math.max(0, Math.min(1, finito(d) ? d : 0));
  const P = n.pose;
  let i = 0;
  while (i < P.length - 2 && x > P[i + 1].t) i++;
  const a = P[i], b = P[i + 1];
  const t = (x - a.t) / (b.t - a.t);
  const fuori = {
    radice: a.radice, punto: mix(a.punto, b.punto, t),
    busto: { avanti: lerp(a.busto.avanti, b.busto.avanti, t), fianco: lerp(a.busto.fianco, b.busto.fianco, t) },
    testa: lerp(a.testa, b.testa, t), braccia: {}, gambe: {},
  };
  for (const k of ['braccia', 'gambe']) for (const lato of Object.keys(LATI)) fuori[k][lato] = interpolaArto(a[k][lato], b[k][lato], t);
  return fuori;
}

// ---------- Ricostruzione del corpo ----------

// Distanza (cm, verso la punta) dalla caviglia al punto della suola sotto le dita: col tallone alzato il piede ruota lì.
const PUNTA_APPOGGIO = 15;

// Rotazione di v attorno all'asse ax (unitario) di un angolo in radianti.
function ruota(v, ax, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return add(mul(v, c), mul(cross(ax, v), s), mul(ax, dot(ax, v) * (1 - c)));
}

// Assi del busto: avanti > 0 si piega verso dove guarda la persona (90 = a pancia in giù),
// avanti < 0 si inclina indietro (-90 = sdraiata sulla schiena, testa verso -z);
// fianco > 0 la inclina verso il suo lato sinistro (+x): 90 = sdraiata sul fianco sinistro.
export function assiBusto(avanti, fianco) {
  const fi = fianco * RAD, av = avanti * RAD;
  let u = [Math.sin(fi), Math.cos(fi), 0];
  let lat = [Math.cos(fi), -Math.sin(fi), 0];
  let f = [0, 0, 1];
  u = ruota(u, X, av); lat = ruota(lat, X, av); f = ruota(f, X, av);
  return { u, f, lat };
}

// Gomito o ginocchio fra S e T, con i segmenti L1 e L2, piegato verso polo. Mai NaN.
function giunto(S, T, L1, L2, polo) {
  let v = sub(T, S);
  let d = len(v);
  const dir = d > 1e-6 ? mul(v, 1 / d) : nrm(polo);
  d = Math.max(Math.abs(L1 - L2) + 0.1, Math.min(d, L1 + L2 - 0.05));
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let pp = sub(polo, mul(dir, dot(polo, dir)));
  if (len(pp) < 1e-6) pp = Math.abs(dir[1]) < 0.9 ? sub(UP, mul(dir, dir[1])) : sub(X, mul(dir, dir[0]));
  return add(S, mul(dir, a), mul(nrm(pp), h));
}

// Avanti di un segmento (verso la rotula o il davanti della tibia): perpendicolare al segmento, dalla parte del petto.
function davantiDi(dir, lat, f) {
  const v = cross(dir, lat);
  if (len(v) > 0.05) return nrm(v);
  const w = sub(f, mul(dir, dot(f, dir)));
  return len(w) > 0.05 ? nrm(w) : [0, 0, 1];
}

const ortogonale = (v, a, riserva) => {
  const w = sub(v, mul(a, dot(v, a)));
  return len(w) > 1e-3 ? nrm(w) : riserva;
};

// La posa completa del manichino al tempo d. respiro: fase 0..1 del respiro (solo nelle tenute).
// Restituisce la posa per manichino() più i punti che servono ad attrezzi, bollini e controlli.
export function posaDescritta(desc, d, respiro = 0) {
  const n = completa(desc);
  const P = posaChiave(n, d);
  let avanti = P.busto.avanti;
  if (n.tenuta && n.tenuta.respiro) avanti += (n.tenuta.respiro / CORPO.busto) / RAD * Math.sin(2 * Math.PI * respiro);
  const { u, f, lat } = assiBusto(avanti, P.busto.fianco);
  const bacino = P.radice === 'bacino' ? P.punto : sub(P.punto, mul(u, CORPO.busto));
  const T = (s, du, df) => add(bacino, mul(lat, s), mul(u, du), mul(f, df));
  const h = P.testa * RAD;
  const tu = add(mul(u, Math.cos(h)), mul(f, Math.sin(h)));
  const tf = sub(mul(f, Math.cos(h)), mul(u, Math.sin(h)));
  const collo = T(0, 48.5, -1);
  const testa = add(collo, mul(tu, 13.5), mul(tf, 2.2));
  const dove = (v) => (oggetto(v) ? T(v.busto[0], v.busto[1], v.busto[2]) : v);

  const lato = {};
  const manca = {};
  for (const s of [1, -1]) {
    const nome = LATO_DI[s];
    const br = P.braccia[nome], ga = P.gambe[nome];
    // Braccio
    const S = T(CORPO.spalla.x * s, CORPO.spalla.su, CORPO.spalla.avanti);
    let E, dA, mancaMano = 0;
    if (br.omero) {
      E = add(S, mul(nrm(br.omero), CORPO.omero));
      dA = nrm(br.avambraccio);
    } else {
      const bersaglio = dove(br.mano);
      const polo = br.gomito ? nrm(br.gomito) : nrm(add(mul(f, -0.8), mul(u, -0.5), mul(lat, 0.5 * s)));
      E = giunto(S, bersaglio, CORPO.omero, CORPO.avambraccio, polo);
      dA = nrm(sub(bersaglio, E));
      if (len(dA) < 0.5) dA = nrm(sub(E, S));
      mancaMano = len(sub(add(E, mul(dA, CORPO.avambraccio)), bersaglio));
    }
    const G = add(E, mul(dA, CORPO.avambraccio));
    const W = add(E, mul(dA, CORPO.polso));
    const presa = ortogonale(br.presa ? nrm(br.presa) : mul(X, s), dA, nrm(cross(dA, u)));
    let avv = cross(presa, dA);
    if (dot(avv, f) < 0) avv = mul(avv, -1);
    // Gamba
    const Hj = T(CORPO.anca.x * s, CORPO.anca.su, CORPO.anca.avanti);
    let K, dT, mancaCaviglia = 0;
    let pf, giu, dita = null, puntaFerma = null;
    const tallone = (ga.tallone || 0) * RAD;
    const piedeLibero = ga.piede === 'libero';
    const orienta = (dirTibia) => {
      if (piedeLibero) {
        const av = davantiDi(dirTibia, lat, f);
        pf = nrm(add(mul(av, Math.cos(15 * RAD)), mul(dirTibia, Math.sin(15 * RAD))));
        giu = ortogonale(dirTibia, pf, mul(UP, -1));
      } else {
        pf = nrm(ga.punta || [0.14 * s, 0, 1]);
        giu = ortogonale(ga.suola ? nrm(ga.suola) : [0, -1, 0], pf, ortogonale([0, -1, 0], pf, mul(f, -1)));
      }
    };
    if (ga.coscia) {
      K = add(Hj, mul(nrm(ga.coscia), CORPO.coscia));
      dT = nrm(ga.tibia);
      orienta(dT);
      if (tallone) {
        const ax = nrm(cross(mul(giu, -1), pf));
        pf = ruota(pf, ax, tallone); giu = ruota(giu, ax, tallone);
      }
    } else {
      let bersaglio = dove(ga.caviglia);
      if (!piedeLibero) {
        orienta(null);
        if (tallone) {
          // Il tallone si alza ruotando il piede attorno all'appoggio sotto le dita, che resta dov'è.
          const ax = nrm(cross(mul(giu, -1), pf));
          const B = add(bersaglio, mul(pf, PUNTA_APPOGGIO), mul(giu, CORPO.caviglia));
          // Le dita restano appoggiate come col piede piatto.
          dita = add(B, mul(pf, 19 - PUNTA_APPOGGIO), mul(giu, 5.6 - CORPO.caviglia));
          puntaFerma = add(B, mul(pf, 20 - PUNTA_APPOGGIO), mul(giu, 7 - CORPO.caviglia));
          bersaglio = add(B, ruota(sub(bersaglio, B), ax, tallone));
          pf = ruota(pf, ax, tallone); giu = ruota(giu, ax, tallone);
        }
      }
      // Di serie il ginocchio segue la punta del piede (col piede libero: il petto), appena in fuori.
      const polo = ga.ginocchio ? nrm(ga.ginocchio) : nrm(add(piedeLibero ? f : pf, mul(lat, 0.1 * s)));
      K = giunto(Hj, bersaglio, CORPO.coscia, CORPO.tibia, polo);
      dT = nrm(sub(bersaglio, K));
      if (len(dT) < 0.5) dT = nrm(sub(K, Hj));
      mancaCaviglia = len(sub(add(K, mul(dT, CORPO.tibia)), bersaglio));
      if (piedeLibero) orienta(dT);
    }
    const A = add(K, mul(dT, CORPO.tibia));
    const davantiTibia = davantiDi(dT, lat, f);
    lato[s] = {
      S, E, W, G, Hj, K, A, pf, giu, dita, presa, polpaccio: davantiTibia, davantiTibia,
      mano: { asse: presa, avvolgi: mul(nrm(avv), 1.1) },
      pianta: add(A, mul(pf, 4), mul(giu, CORPO.caviglia)),
      avampiede: add(A, mul(pf, 12), mul(giu, CORPO.caviglia)),
      appoggio: add(A, mul(pf, PUNTA_APPOGGIO), mul(giu, CORPO.caviglia)),
      tallonePunto: add(A, mul(pf, -4), mul(giu, CORPO.caviglia)),
      puntaPiede: puntaFerma || add(A, mul(pf, 20), mul(giu, 7)),
    };
    manca[s] = { mano: mancaMano, caviglia: mancaCaviglia };
  }
  return { t: d, u, f, lat, T, bacino, collo, testa, tu, tf, lato, lati: lato, manca };
}

// ---------- Scena ----------

const posaIniziale = new WeakMap();
function inizioDi(desc) {
  if (!posaIniziale.has(desc)) posaIniziale.set(desc, posaDescritta(desc, 0, 0));
  return posaIniziale.get(desc);
}

// Punto del corpo per un bollino (sulla pelle, dalla parte di chi guarda se lato = 'vicino').
function puntoCorpo(nome, ps, s) {
  const l = ps.lato[s];
  const { T, tu, tf, testa, lat } = ps;
  switch (nome) {
    case 'testa': return add(testa, mul(tu, 10));
    case 'sguardo': return add(testa, mul(tf, 10.8), mul(tu, 1.5));
    case 'spalla': return add(l.S, mul(ps.u, 6.5));
    case 'gomito': return add(l.E, mul(nrm(sub(l.E, mix(l.S, l.G, 0.5))), 3.5));
    case 'mano': return l.G;
    case 'anca': return add(l.Hj, mul(lat, s * 9));
    case 'ginocchio': return add(l.K, mul(davantiDi(nrm(sub(l.K, l.Hj)), lat, ps.f), 5.5));
    case 'caviglia': return l.A;
    case 'piede': return add(l.A, mul(l.pf, 17), mul(l.giu, 4.5));
    case 'tallone': return add(l.A, mul(l.pf, -5), mul(l.giu, 5));
    case 'bacino': return T(s * 4, 3, 11);
    case 'glutei': return T(s * 7, 2, -12);
    case 'schiena': return T(s * 3, 27, -12.5);
    case 'scapole': return T(s * 15, 40, -7.5);
    case 'petto': return T(s * 8, 30, 15);
    case 'addome': return T(s * 3, 15, 12.5);
    default: return T(0, 20, 0);
  }
}

function risolviPunto(r, ps, s0, ancoreAttrezzi) {
  if (Array.isArray(r)) return r;
  if (typeof r === 'string') return puntoCorpo(r, ps, s0);
  let p;
  if (r.corpo) p = puntoCorpo(r.corpo, ps, r.lato === 'lontano' ? -s0 : s0);
  else {
    const anc = ancoreAttrezzi[r.attrezzo] || {};
    p = anc[r.parte] || anc[Object.keys(anc)[0]] || [0, 0, 0];
  }
  return r.sposta ? add(p, r.sposta) : p;
}

// Ombra a terra sotto la persona e gli attrezzi bassi, più le ombre di contatto dei piedi appoggiati.
function ombre(k, ps, haTappetino) {
  const y = haTappetino ? 0.95 : 0;
  const pts = [];
  for (const s of [1, -1]) { const l = ps.lato[s]; pts.push(l.S, l.Hj, l.K, l.A, l.G, l.pianta); }
  pts.push(ps.testa);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
  k.ombra(k.G('ombra', -1e6), [(x0 + x1) / 2, y, (z0 + z1) / 2], Math.max(34, (x1 - x0) / 2 + 22), Math.max(34, (z1 - z0) / 2 + 22));
  const base = k.G('ombraPiedi', -1e6 + 1);
  for (const s of [1, -1]) {
    const l = ps.lato[s];
    if (l.pianta[1] < 3 && l.giu[1] < -0.7) {
      const c = add(l.A, mul(l.pf, 7));
      k.ombra(base, [c[0], y, c[2]], 6.5, 13, { forte: true }, 20);
    }
  }
}

// La scena al tempo d per la camera cam: { prims, ancore, posa, solidi }.
export function scenaDescritta(desc, d, cam, { respiro = 0 } = {}) {
  const n = completa(desc);
  const ps = posaDescritta(desc, d, respiro);
  const inizio = inizioDi(desc);
  const k = costruttore(cam);
  ombre(k, ps, n.attrezzi.some((a) => a.tipo === 'tappetino'));
  const ancoreAttrezzi = {};
  const solidi = [];
  n.attrezzi.forEach((a, i) => {
    const r = disegnaAttrezzo(a, { k, cam, punti: ps, inizio, prefisso: `a${i}:` });
    if (a.id) ancoreAttrezzi[a.id] = r.ancore;
    for (const s of r.solidi) solidi.push({ ...s, nome: a.id || s.nome });
  });
  const { s0, dBusto } = manichino(k, ps, {
    avambracci: true,
    prof: {
      avambraccio: (vicino, dd, dB) => (vicino ? Math.max(dd, dB + 1.5) : dd),
      mano: (vicino, dd) => dd + 0.2,
    },
    ...callbackMuscoli(n.muscoli, ps, cam),
  });
  const prims = k.ordina();
  const ancore = {};
  for (const p of n.parti) ancore[p.chiave] = k.P(risolviPunto(p.punto, ps, s0, ancoreAttrezzi));
  return { prims, ancore, posa: ps, s0, dBusto, solidi };
}

// Le parti numerate di «Prepara l'attrezzo», nella forma di scena-a.js (lato = colonna forzata).
export function partiDescritte(desc) {
  return completa(desc).parti.map((p) => ({
    chiave: p.chiave, nome: p.nome, cosa: p.cosa, ...(p.colonna ? { lato: p.colonna === 'sinistra' ? 's' : 'd' } : {}),
  }));
}

const TEMPI = [0, 0.25, 0.5, 0.75, 1];
// Configurazione per creaScenaConf di scena-a.js: camera, scena(t, cam, respiro), colonne dei bollini, inquadratura.
export function confDescritta(desc) {
  const n = completa(desc);
  const scena = (t, cam, respiro = 0) => scenaDescritta(desc, t, cam, { respiro });
  return {
    camera: n.camera,
    scena,
    colonne: 26,
    respiro: !!(n.tenuta && n.tenuta.respiro),
    inquadra: (cam, modo, W, H, conParti) => cam.adattaScena((t) => scena(t, cam).prims, TEMPI, W, H,
      conParti ? [12, 40, 8, 40] : [8, 10, 6, 10],
      (p) => p.tipo !== 'ombra' && (conParti || !p.fuoriQuadro)),
  };
}

// ---------- Controlli (per le prove e per la galleria) ----------

const RAGGI = { S: 5, E: 3.9, G: 3, Hj: 8, K: 5.6, A: 3.5 };
// Nome con l'articolo e il lato: «il ginocchio destro», «la mano sinistra».
const NOMI = { S: ['la spalla', 'f'], E: ['il gomito', 'm'], W: ['il polso', 'm'], G: ['la mano', 'f'], Hj: ['l\'anca', 'f'], K: ['il ginocchio', 'm'], A: ['la caviglia', 'f'] };
const nomeLato = (k, s) => `${NOMI[k][0]} ${NOMI[k][1] === 'f' ? (s > 0 ? 'sinistra' : 'destra') : (s > 0 ? 'sinistro' : 'destro')}`;
const f1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const latoTesto = (s) => (s > 0 ? 'sinistro' : 'destro');
const latoTestoF = (s) => (s > 0 ? 'sinistra' : 'destra');

function dentroSolido(p, sol, margine) {
  const v = sub(p, sol.c);
  let fuori = Infinity;
  for (let i = 0; i < 3; i++) fuori = Math.min(fuori, sol.h[i] - Math.abs(dot(v, sol.ax[i])));
  return fuori > margine ? fuori : 0;
}

// Controlla la descrizione: restituisce l'elenco dei problemi (vuoto = va bene). Non lancia errori.
// Guarda: descrizione valida, niente NaN, arti di lunghezza giusta, punti raggiunti, appoggi fermi,
// ginocchia che si piegano nel verso giusto, niente sotto il pavimento, corpo che non attraversa gli attrezzi
// fermi, bollini non sovrapposti e dentro il riquadro.
export function controlla(desc, { camera: creaCamera = camera } = {}) {
  const id = desc && desc.id ? desc.id : '?';
  let n;
  try { n = completa(desc); } catch (e) { return [e.message]; }
  const problemi = [];
  const una = new Set();
  const segnala = (chiave, testo) => { if (!una.has(chiave)) { una.add(chiave); problemi.push(`«${id}»: ${testo}`); } };
  const passi = 20;
  const inizio = posaDescritta(desc, 0, 0);
  const fasiRespiro = n.tenuta ? [0, 0.25, 0.75] : [0];
  for (let i = 0; i <= passi; i++) {
    const t = i / passi;
    for (const r of fasiRespiro) {
      const ps = posaDescritta(desc, t, r);
      const tt = `a t = ${f1(t)}`;
      for (const s of [1, -1]) {
        const l = ps.lato[s];
        for (const k of ['S', 'E', 'W', 'G', 'Hj', 'K', 'A']) {
          if (!l[k].every(Number.isFinite)) segnala(`nan${k}`, `coordinate non valide (NaN) per ${nomeLato(k, s)} ${tt}`);
        }
        const lung = [['S', 'E', CORPO.omero, 'braccio'], ['E', 'G', CORPO.avambraccio, 'avambraccio'], ['Hj', 'K', CORPO.coscia, 'coscia'], ['K', 'A', CORPO.tibia, 'tibia']];
        for (const [a, b, L, nome] of lung) {
          if (Math.abs(len(sub(l[a], l[b])) - L) > 0.05) segnala(`lung${nome}${s}`, `${nome} ${latoTesto(s)} di lunghezza sbagliata ${tt}`);
        }
        if (ps.manca[s].mano > 1.5) segnala(`mano${s}`, `la mano ${latoTestoF(s)} non arriva al punto dichiarato ${tt} (mancano ${f1(ps.manca[s].mano)} cm): avvicina il punto alla spalla o sposta il corpo`);
        if (ps.manca[s].caviglia > 1.5) segnala(`cav${s}`, `la caviglia ${latoTestoF(s)} non arriva al punto dichiarato ${tt} (mancano ${f1(ps.manca[s].caviglia)} cm): avvicina il punto all'anca o abbassa il bacino`);
        // Ginocchio al contrario: piegato più di 12 gradi con la tibia che va in avanti rispetto alla coscia.
        const dC = nrm(sub(l.K, l.Hj)), dT = nrm(sub(l.A, l.K));
        if (dot(dC, dT) < Math.cos(12 * RAD) && dot(cross(dC, dT), ps.lat) < 0) segnala(`ginocchio${s}`, `il ginocchio ${latoTesto(s)} si piega al contrario ${tt}: cambia «ginocchio» (verso cui punta) o le direzioni di coscia e tibia`);
        for (const k of ['S', 'E', 'G', 'Hj', 'K', 'A']) {
          if (l[k][1] - RAGGI[k] < -1) segnala(`terra${k}${s}`, `${nomeLato(k, s)} va sotto il pavimento ${tt}`);
        }
        for (const [p, nome] of [[l.pianta, 'la pianta del piede'], [l.puntaPiede, 'la punta del piede'], [l.tallonePunto, 'il tallone']]) {
          if (p[1] < -1) segnala(`terraP${nome}${s}`, `${nome} ${latoTesto(s)} va sotto il pavimento ${tt}`);
        }
      }
      if (ps.testa[1] - 9.5 < -1) segnala('terraTesta', `la testa va sotto il pavimento ${tt}`);
      // Appoggi fermi
      const misura = {
        piedi: (p) => [p.lato[1].appoggio, p.lato[-1].appoggio], mani: (p) => [p.lato[1].G, p.lato[-1].G],
        ginocchia: (p) => [p.lato[1].K, p.lato[-1].K], gomiti: (p) => [p.lato[1].E, p.lato[-1].E],
        bacino: (p) => [p.bacino], spalle: (p) => [p.lato[1].S, p.lato[-1].S],
      };
      for (const f of n.fermi) {
        const ora = misura[f](ps), prima = misura[f](inizio);
        const mosso = Math.max(...ora.map((p, j) => len(sub(p, prima[j]))));
        if (mosso > 1) segnala(`fermo${f}`, `«${f}» dovrebbe restare fermo ma si sposta di ${f1(mosso)} cm ${tt}`);
      }
    }
  }
  // Corpo dentro gli attrezzi fermi e bollini: servono la camera e le primitive.
  const cam = creaCamera(n.camera);
  {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const sc = scenaDescritta(desc, t, cam);
      for (const p of sc.prims) {
        const pts = p.pts || (p.facce ? [].concat(...p.facce.map((f) => f.pts)) : []);
        if (!pts.every((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]))) { segnala('nanPrim', `disegno con coordinate non valide (NaN) a t = ${f1(t)}`); break; }
      }
      const ps = sc.posa;
      const campioni = [];
      for (const s of [1, -1]) {
        const l = ps.lato[s];
        for (const q of [0.25, 0.5, 0.75]) {
          campioni.push([mix(l.Hj, l.K, q), 5.5, `la coscia ${latoTestoF(s)}`]);
          campioni.push([mix(l.K, l.A, q), 4, `la gamba ${latoTestoF(s)}`]);
          campioni.push([mix(l.S, l.E, q), 4, `il braccio ${latoTesto(s)}`]);
          campioni.push([mix(l.E, l.G, q), 2.8, `l'avambraccio ${latoTesto(s)}`]);
        }
        campioni.push([l.K, 4.5, `il ginocchio ${latoTesto(s)}`]);
        campioni.push([l.E, 3, `il gomito ${latoTesto(s)}`]);
      }
      for (const du of [8, 20, 32]) campioni.push([ps.T(0, du, 0), 8, 'il busto']);
      campioni.push([ps.testa, 8, 'la testa']);
      for (const sol of sc.solidi) {
        for (const [p, r, nome] of campioni) {
          if (dentroSolido(p, sol, r + 1.5)) segnala(`dentro${nome}${sol.nome}`, `${nome} attraversa «${sol.nome}» a t = ${f1(t)}`);
        }
      }
    }
    // Bollini: nel riquadro della schermata Guarda, non uno sopra l'altro.
    if (n.parti.length) {
      const W = 360, H = Math.round(W * 1.08);
      const conf = confDescritta(desc);
      conf.inquadra(cam, 'prepara', W, H, true);
      for (const t of TEMPI) {
        const anc = scenaDescritta(desc, t, cam).ancore;
        const voci = Object.entries(anc);
        for (const [k, [x, y]] of voci) if (x < 0 || x > W || y < 0 || y > H) segnala(`fuori${k}`, `il punto del bollino «${k}» esce dal riquadro a t = ${f1(t)}`);
        for (let a = 0; a < voci.length; a++) {
          for (let b = a + 1; b < voci.length; b++) {
            const dd = Math.hypot(voci[a][1][0] - voci[b][1][0], voci[a][1][1] - voci[b][1][1]);
            if (dd < 8) segnala(`vicini${voci[a][0]}${voci[b][0]}`, `i bollini «${voci[a][0]}» e «${voci[b][0]}» puntano quasi allo stesso punto a t = ${f1(t)}: sposta uno dei due con «sposta»`);
          }
        }
      }
    }
  }
  return problemi;
}

export { TIPI as TIPI_ATTREZZI };
