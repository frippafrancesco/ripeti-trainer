// Libreria degli attrezzi delle scene descritte (vedi descrizioni/LEGGIMI.md).
// Ogni tipo dichiara i suoi campi (controllati da validaAttrezzo), come si disegna con le primitive
// di scena-base.js, i suoi punti per i bollini e i solidi che il corpo non deve attraversare.
// Coordinate in centimetri, nel mondo: x di lato (positivo = lato sinistro della persona), y in alto,
// z verso dove guarda la persona. Solo «maniglie.perno» usa la x «verso l'esterno», come le pose.
// Puro: niente DOM.

import { add, sub, mul, dot, len, nrm, cross, mix, media, UP, X, RAD } from './scena-base.js';

const Z = [0, 0, 1];
const finito = (n) => typeof n === 'number' && Number.isFinite(n);
const vettore = (v, n) => Array.isArray(v) && v.length === n && v.every(finito);

// ---------- Punti del corpo che un attrezzo può seguire ----------
// Ogni riferimento dà uno o due punti: { p, s } con s = +1 lato sinistro, -1 destro, 0 al centro.
// I punti «-davanti», «-sopra», «-fuori», «-dietro» stanno sulla pelle: r = raggio del cuscinetto da appoggiare.

export const RIFERIMENTI = [
  'mani', 'tra-le-mani', 'caviglie', 'piedi', 'ginocchia', 'bacino', 'spalle', 'petto',
  'tibie-davanti', 'tibie-dietro', 'cosce-sopra', 'ginocchia-fuori', 'spalle-sopra', 'petto-davanti', 'schiena-dietro',
];
const PER_LATO = new Set(['mani', 'caviglie', 'piedi', 'ginocchia', 'spalle', 'tibie-davanti', 'tibie-dietro', 'cosce-sopra', 'ginocchia-fuori', 'spalle-sopra']);

function perpendicolareA(dir, rif, riserva) {
  const v = sub(rif, mul(dir, dot(rif, dir)));
  return len(v) > 1e-3 ? nrm(v) : riserva;
}

export function puntiRiferimento(nome, pt, r = 0) {
  const L = pt.lati;
  const due = (fn) => [1, -1].map((s) => ({ p: fn(L[s], s), s }));
  switch (nome) {
    case 'mani': return due((l) => l.G);
    case 'tra-le-mani': return [{ p: mix(L[1].G, L[-1].G, 0.5), s: 0 }];
    case 'caviglie': return due((l) => l.A);
    case 'piedi': return due((l) => l.pianta);
    case 'ginocchia': return due((l) => l.K);
    case 'bacino': return [{ p: pt.T(0, 0, 0), s: 0 }];
    case 'spalle': return due((l) => l.S);
    case 'petto': return [{ p: pt.T(0, 30, 14), s: 0 }];
    case 'tibie-davanti': return due((l) => add(mix(l.K, l.A, 0.8), mul(l.davantiTibia, 4.6 + r)));
    case 'tibie-dietro': return due((l) => add(mix(l.K, l.A, 0.8), mul(l.davantiTibia, -(5.4 + r))));
    case 'cosce-sopra': return due((l) => add(mix(l.Hj, l.K, 0.74), mul(perpendicolareA(nrm(sub(l.K, l.Hj)), UP, pt.u), 7.4 + r)));
    case 'ginocchia-fuori': return due((l, s) => add(l.K, mul(perpendicolareA(nrm(sub(l.K, l.Hj)), mul(pt.lat, s), pt.lat), 5.8 + r)));
    case 'spalle-sopra': return due((l) => add(l.S, mul(pt.u, 6.4 + r), mul(pt.f, -1)));
    case 'petto-davanti': return [{ p: pt.T(0, 30, 14.6 + r), s: 0 }];
    case 'schiena-dietro': return [{ p: pt.T(0, 26, -(11.6 + r)), s: 0 }];
    default: return [];
  }
}

const centroRif = (nome, pt, r) => media(...puntiRiferimento(nome, pt, r).map((x) => x.p));

// ---------- Campi ----------
// Tipi di campo: v3, v2, num, bool, testo, scelta (con valori), rif, id, v3-o-auto, schienale.

const C = {
  id: { tipo: 'id' },
  strato: { tipo: 'scelta', valori: ['fondo', 'dietro', 'auto', 'davanti'] },
  inquadra: { tipo: 'bool' },
  nota: { tipo: 'testo' },
};
const MATERIALI = ['telaio', 'cromo', 'sedile', 'piastra', 'tappetino', 'impugnatura', 'manubrio', 'rullo'];

export const TIPI = {
  tappetino: {
    campi: { ...C, centro: { tipo: 'v2' }, lunghezza: { tipo: 'num', min: 20 }, larghezza: { tipo: 'num', min: 20 }, lungo: { tipo: 'scelta', valori: ['z', 'x'] } },
    predefiniti: { centro: [0, 0], lunghezza: 180, larghezza: 62, lungo: 'z', strato: 'fondo', inquadra: false },
  },
  panca: {
    campi: { ...C, centro: { tipo: 'v2' }, lungo: { tipo: 'scelta', valori: ['z', 'x'] }, lunghezza: { tipo: 'num', min: 40 }, larghezza: { tipo: 'num', min: 15 }, altezza: { tipo: 'num', min: 15 } },
    obbligatori: ['centro'],
    predefiniti: { lungo: 'z', lunghezza: 112, larghezza: 28, altezza: 44, strato: 'dietro', inquadra: true },
  },
  sedile: {
    campi: { ...C, piano: { tipo: 'v3-o-auto' }, larghezza: { tipo: 'num', min: 15 }, profondita: { tipo: 'num', min: 15 }, colonna: { tipo: 'bool' }, schienale: { tipo: 'schienale' } },
    predefiniti: { piano: 'auto', larghezza: 38, profondita: 38, colonna: true, schienale: null, strato: 'dietro', inquadra: true },
  },
  tubo: {
    campi: { ...C, da: { tipo: 'v3' }, a: { tipo: 'v3' }, raggio: { tipo: 'num', min: 0.3, max: 12 }, materiale: { tipo: 'scelta', valori: MATERIALI } },
    obbligatori: ['da', 'a'],
    predefiniti: { raggio: 2.5, materiale: 'telaio', strato: 'auto', inquadra: true },
  },
  blocco: {
    campi: { ...C, centro: { tipo: 'v3' }, misure: { tipo: 'v3' }, gira: { tipo: 'num' }, materiale: { tipo: 'scelta', valori: MATERIALI } },
    obbligatori: ['centro', 'misure'],
    predefiniti: { gira: 0, materiale: 'telaio', strato: 'auto', inquadra: true },
  },
  'pacco-pesi': {
    campi: { ...C, base: { tipo: 'v2' }, altezza: { tipo: 'num', min: 80, max: 260 }, segue: { tipo: 'rif' }, rapporto: { tipo: 'num', min: 0, max: 2 }, gira: { tipo: 'num' } },
    obbligatori: ['base', 'segue'],
    predefiniti: { altezza: 150, rapporto: 0.5, gira: 0, strato: 'auto', inquadra: true },
  },
  cavo: {
    campi: { ...C, carrucola: { tipo: 'v3' }, torre: { tipo: 'v2' }, altezza: { tipo: 'num', min: 80, max: 260 }, segue: { tipo: 'rif' }, maniglia: { tipo: 'scelta', valori: ['sbarra', 'triangolo', 'corda', 'nessuna'] }, rapporto: { tipo: 'num', min: 0, max: 2 } },
    obbligatori: ['carrucola'],
    predefiniti: { torre: null, altezza: 200, segue: 'tra-le-mani', maniglia: 'sbarra', rapporto: 0.5, strato: 'auto', inquadra: true },
  },
  manubrio: {
    campi: { ...C, presa: { tipo: 'scelta', valori: ['mani', 'tra-le-mani'] }, asse: { tipo: 'v3' }, sposta: { tipo: 'num' }, disco: { tipo: 'num', min: 3, max: 12 } },
    predefiniti: { presa: 'mani', asse: [0, 1, 0], sposta: 0, disco: 6, strato: 'auto', inquadra: true },
  },
  bilanciere: {
    campi: { ...C, dischi: { tipo: 'num', min: 8, max: 24 } },
    predefiniti: { dischi: 20, strato: 'auto', inquadra: true },
  },
  maniglie: {
    campi: { ...C, perno: { tipo: 'v3' }, lunghezza: { tipo: 'num', min: 6, max: 30 } },
    obbligatori: ['perno'],
    predefiniti: { lunghezza: 13, strato: 'auto', inquadra: true },
  },
  cuscinetto: {
    campi: { ...C, segue: { tipo: 'rif' }, posizione: { tipo: 'v3' }, fisso: { tipo: 'bool' }, raggio: { tipo: 'num', min: 2, max: 15 }, lunghezza: { tipo: 'num', min: 5, max: 80 }, asse: { tipo: 'v3' }, unico: { tipo: 'bool' }, perno: { tipo: 'v3-o-ginocchia' }, lato: { tipo: 'scelta', valori: ['sinistro', 'destro'] } },
    predefiniti: { segue: null, posizione: null, fisso: false, raggio: 5, lunghezza: null, asse: null, unico: null, perno: null, lato: 'destro', strato: null, inquadra: true },
  },
  pedana: {
    campi: { ...C, segue: { tipo: 'scelta', valori: ['piedi'] }, centro: { tipo: 'v3' }, normale: { tipo: 'v3' }, fisso: { tipo: 'bool' }, larghezza: { tipo: 'num', min: 10 }, altezza: { tipo: 'num', min: 10 }, spessore: { tipo: 'num', min: 1, max: 20 } },
    predefiniti: { segue: null, centro: null, normale: [0, 1, 0], fisso: false, larghezza: 56, altezza: 40, spessore: 3, strato: 'auto', inquadra: true },
  },
};

// Le parti di ogni tipo a cui può puntare un bollino; la prima è quella di riserva.
export const PARTI_ATTREZZO = {
  tappetino: ['tappetino'], panca: ['panca'], sedile: ['piano', 'schienale'], tubo: ['centro'], blocco: ['centro'],
  'pacco-pesi': ['pacco', 'perno'], cavo: ['carrucola', 'maniglia', 'cavo', 'pacco', 'perno'], manubrio: ['manubrio'],
  bilanciere: ['bilanciere'], maniglie: ['maniglia', 'perno'], cuscinetto: ['cuscinetto', 'perno'], pedana: ['pedana'],
};

function controllaCampo(nome, def, v, dove) {
  const no = (cosa) => `${dove}: il campo «${nome}» ${cosa}`;
  switch (def.tipo) {
    case 'id': return typeof v === 'string' && /^[a-z0-9-]+$/.test(v) ? null : no('deve essere un nome in minuscolo, per esempio "sedile-1"');
    case 'testo': return typeof v === 'string' ? null : no('deve essere un testo');
    case 'bool': return typeof v === 'boolean' ? null : no('deve essere true o false');
    case 'v3': return vettore(v, 3) ? null : no('deve essere [x, y, z] con tre numeri');
    case 'v2': return vettore(v, 2) ? null : no('deve essere [x, z] con due numeri');
    case 'num':
      if (!finito(v)) return no('deve essere un numero');
      if (def.min !== undefined && v < def.min) return no(`deve essere almeno ${def.min}`);
      if (def.max !== undefined && v > def.max) return no(`deve essere al massimo ${def.max}`);
      return null;
    case 'scelta': return def.valori.indexOf(v) >= 0 ? null : no(`deve essere uno di: ${def.valori.map((x) => `"${x}"`).join(', ')}`);
    case 'rif': return RIFERIMENTI.indexOf(v) >= 0 ? null : no(`deve essere uno di: ${RIFERIMENTI.map((x) => `"${x}"`).join(', ')}`);
    case 'v3-o-auto': return v === 'auto' || vettore(v, 3) ? null : no('deve essere "auto" oppure [x, y, z]');
    case 'v3-o-ginocchia': return v === 'ginocchia' || vettore(v, 3) ? null : no('deve essere "ginocchia" oppure [x, y, z]');
    case 'schienale': {
      if (v === null) return null;
      if (!v || typeof v !== 'object' || Array.isArray(v)) return no('deve essere null oppure { angolo, altezza }');
      for (const k of Object.keys(v)) if (k !== 'angolo' && k !== 'altezza') return no(`ha un campo sconosciuto «${k}» (ammessi: angolo, altezza)`);
      if (!(v.angolo === 'auto' || finito(v.angolo))) return no('ha «angolo» che deve essere "auto" o un numero di gradi');
      if (v.altezza !== undefined && !(finito(v.altezza) && v.altezza >= 20)) return no('ha «altezza» che deve essere un numero di almeno 20');
      return null;
    }
    default: return no('ha un tipo sconosciuto');
  }
}

// Controlla un attrezzo della descrizione: restituisce l'elenco degli errori (vuoto se va bene).
export function validaAttrezzo(a, dove) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return [`${dove}: deve essere un oggetto { tipo: …, … }`];
  const def = TIPI[a.tipo];
  if (!def) return [`${dove}: tipo «${a.tipo}» sconosciuto; i tipi sono: ${Object.keys(TIPI).join(', ')}`];
  const err = [];
  for (const [k, v] of Object.entries(a)) {
    if (k === 'tipo') continue;
    if (!def.campi[k]) { err.push(`${dove} (${a.tipo}): campo sconosciuto «${k}»; i campi ammessi sono: ${Object.keys(def.campi).join(', ')}`); continue; }
    const e = controllaCampo(k, def.campi[k], v, `${dove} (${a.tipo})`);
    if (e) err.push(e);
  }
  for (const k of def.obbligatori || []) if (a[k] === undefined) err.push(`${dove} (${a.tipo}): manca il campo obbligatorio «${k}»`);
  if (a.tipo === 'cuscinetto' && (a.segue === undefined) === (a.posizione === undefined)) err.push(`${dove} (cuscinetto): serve «segue» oppure «posizione» (uno solo dei due)`);
  if (a.tipo === 'pedana' && (a.segue === undefined) === (a.centro === undefined)) err.push(`${dove} (pedana): serve «segue: "piedi"» oppure «centro» (uno solo dei due)`);
  if (a.tipo === 'cuscinetto' && a.perno === 'ginocchia' && a.segue === undefined) err.push(`${dove} (cuscinetto): «perno: "ginocchia"» va usato con «segue»`);
  return err;
}

// Attrezzo con i valori di riserva al posto dei campi mancanti.
export function completaAttrezzo(a) {
  const out = { ...TIPI[a.tipo].predefiniti, ...a };
  if (a.tipo === 'cuscinetto') {
    const centrale = out.segue === 'petto-davanti' || out.segue === 'schiena-dietro';
    if (out.unico === null) out.unico = out.segue ? !(out.segue === 'ginocchia-fuori' || out.segue === 'spalle-sopra') : true;
    if (centrale) out.unico = true;
    if (out.strato === null) {
      out.strato = ({ 'tibie-davanti': 'davanti', 'cosce-sopra': 'davanti', 'spalle-sopra': 'davanti', 'tibie-dietro': 'dietro', 'schiena-dietro': 'dietro' })[out.segue] || 'auto';
    }
  }
  return out;
}

// ---------- Disegno ----------

const PROF = { fondo: -2e6, dietro: -5000 };
// Gruppo con la profondità giusta per lo strato: «auto» usa il punto dato, gli altri un valore fisso
// (con un piccolo resto per l'ordine fra attrezzi dello stesso strato).
function gruppo(ctx, a, nome, punto, delta = 0) {
  const { k, cam } = ctx;
  const d = cam.prof(punto);
  let p;
  if (a.strato === 'fondo') p = PROF.fondo + d * 0.01;
  else if (a.strato === 'dietro') p = PROF.dietro + d * 0.01;
  else if (a.strato === 'davanti') p = 1e4 + d * 0.01;
  else p = d + delta;
  const put = k.G(`${ctx.prefisso}${nome}`, p);
  if (a.inquadra !== false) return put;
  return (prim) => { prim.fuoriQuadro = true; return put(prim); };
}

const rotY = (v, gradi) => {
  const c = Math.cos(gradi * RAD), s = Math.sin(gradi * RAD);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};
const assiGira = (gradi) => [rotY(X, gradi), UP, rotY(Z, gradi)];

// +1 se la direzione guarda verso chi guarda la scena, -1 altrimenti: i bollini vanno sul lato vicino.
const versoCamera = (ctx, dir) => (dot(dir, ctx.cam.w) >= 0 ? 1 : -1);

// Solido orientato per i controlli: centro, mezze misure, assi.
const solido = (c, h, ax, nome) => ({ c, h, ax: ax || [X, UP, Z], nome });

function disegnaTappetino(a, ctx) {
  const [cx, cz] = a.centro;
  const h = a.lungo === 'z' ? [a.larghezza / 2, 0.45, a.lunghezza / 2] : [a.lunghezza / 2, 0.45, a.larghezza / 2];
  ctx.k.scatola(gruppo(ctx, a, 'tappetino', [cx, 0, cz]), 'tappetino', [cx, 0.45, cz], h);
  return { ancore: { tappetino: [cx + versoCamera(ctx, X) * h[0] * 0.7, 1, cz + versoCamera(ctx, Z) * h[2] * 0.6] }, solidi: [] };
}

function disegnaPanca(a, ctx) {
  const { k } = ctx;
  const [cx, cz] = a.centro;
  const L = a.lunghezza, W = a.larghezza, H = a.altezza;
  // Locale: q = attraverso, y in alto, l = lungo la panca.
  const lungoZ = a.lungo === 'z';
  const P = (q, y, l) => (lungoZ ? [cx + q, y, cz + l] : [cx + l, y, cz + q]);
  const ax = lungoZ ? [X, UP, Z] : [Z, UP, X];
  const g = gruppo(ctx, a, 'panca', P(0, H / 2, 0));
  for (const l of [-L / 2 + 14, L / 2 - 14]) {
    k.cil(g, 'telaio', P(-21, 2.5, l), P(21, 2.5, l), 2.5);
    k.cil(g, 'telaio', P(0, 3, l), P(0, H - 8, l), 2.6);
  }
  k.cil(g, 'telaio', P(0, H - 7.5, -L / 2 + 6), P(0, H - 7.5, L / 2 - 6), 2.4);
  k.scatola(g, 'telaio', P(0, H - 5.7, 0), [W / 2 - 3, 0.9, L / 2 - 4], ax);
  k.scatola(g, 'sedile', P(0, H - 3.4, 0), [W / 2, 3.4, L / 2], ax, { sedile: true });
  const mezze = lungoZ ? [W / 2, 3.4, L / 2] : [L / 2, 3.4, W / 2];
  return {
    ancore: { panca: P(versoCamera(ctx, ax[0]) * W / 2 * 0.6, H - 3, versoCamera(ctx, ax[2]) * L / 2 * 0.75) },
    solidi: [solido(P(0, H - 3.4, 0), mezze, null, 'panca')],
  };
}

function disegnaSedile(a, ctx) {
  const { k } = ctx;
  const p0 = ctx.inizio;
  const piano = a.piano === 'auto' ? add(p0.T(0, 0, 0), [0, -10.5, 0], mul([p0.f[0], 0, p0.f[2]], 4)) : a.piano;
  const W = a.larghezza, D = a.profondita, sp = 7;
  const g = gruppo(ctx, a, 'sedile', add(piano, [0, -10, 0]));
  const cuscino = add(piano, [0, -sp / 2, 0]);
  k.scatola(g, 'telaio', add(piano, [0, -sp - 0.8, 0]), [W / 2 - 4, 0.8, D / 2 - 4]);
  k.scatola(g, 'sedile', cuscino, [W / 2, sp / 2, D / 2], undefined, { sedile: true });
  const solidi = [solido(cuscino, [W / 2, sp / 2, D / 2], null, 'sedile')];
  const ancore = { piano: add(piano, [versoCamera(ctx, X) * W / 2 * 0.7, 0, versoCamera(ctx, Z) * D / 2 * 0.7]) };
  if (a.colonna && piano[1] - sp > 6) {
    const gc = gruppo(ctx, a, 'sedile-colonna', add(piano, [0, -piano[1] / 2, 0]), -0.5);
    k.cil(gc, 'telaio', [piano[0], 3, piano[2]], [piano[0], piano[1] - sp - 1.6, piano[2]], 3);
    k.cil(gc, 'telaio', [piano[0], 2.5, piano[2] - D / 2], [piano[0], 2.5, piano[2] + D / 2], 2.5);
  }
  const sc = a.schienale;
  if (sc) {
    const alt = sc.altezza || 58;
    let c, ax;
    if (sc.angolo === 'auto') {
      // Appoggiato alla schiena com'è a t = 0.
      ax = [p0.lat, p0.u, p0.f];
      c = p0.T(0, Math.max(alt / 2 - 6, 14), -11.8 - 3.5);
    } else {
      const ang = sc.angolo * RAD;
      const uB = [0, Math.cos(ang), -Math.sin(ang)], fB = [0, Math.sin(ang), Math.cos(ang)];
      ax = [X, uB, fB];
      const piede = add(piano, [0, 2, -D / 2 + 3.5]);
      c = add(piede, mul(uB, alt / 2), mul(fB, 0));
    }
    const gs = gruppo(ctx, a, 'schienale', c, -1);
    const basso = sub(c, mul(ax[1], alt / 2));
    k.cil(gs, 'telaio', add(basso, mul(ax[2], -4)), [basso[0], piano[1] - sp, basso[2] - 4], 2.2);
    k.scatola(gs, 'sedile', c, [W / 2 - 2, alt / 2, 3.5], ax, { sedile: true });
    solidi.push(solido(c, [W / 2 - 2, alt / 2, 3.5], ax, 'schienale'));
    ancore.schienale = add(c, mul(ax[0], versoCamera(ctx, ax[0]) * (W / 2 - 2) * 0.8), mul(ax[1], alt * 0.3), mul(ax[2], -3.5));
  }
  return { ancore, solidi };
}

function disegnaTubo(a, ctx) {
  ctx.k.cil(gruppo(ctx, a, 'tubo', mix(a.da, a.a, 0.5)), a.materiale, a.da, a.a, a.raggio);
  return { ancore: { centro: mix(a.da, a.a, 0.5) }, solidi: [] };
}

function disegnaBlocco(a, ctx) {
  const ax = assiGira(a.gira);
  const h = mul(a.misure, 0.5);
  ctx.k.scatola(gruppo(ctx, a, 'blocco', a.centro), a.materiale, a.centro, h, ax, a.materiale === 'sedile' ? { sedile: true } : {});
  return { ancore: { centro: add(a.centro, mul(ax[0], versoCamera(ctx, ax[0]) * h[0] * 0.6), mul(ax[2], versoCamera(ctx, ax[2]) * h[2]), mul(UP, h[1] * 0.5)) }, solidi: [solido(a.centro, h, ax, a.id || 'blocco')] };
}

// Torre del pacco pesi (come quella della lat machine): base, montanti, guide, 14 piastre, perno ambra.
const PIASTRE = 14, PASSO = 2.9, SPESS = 2.6, Y0 = 8, PERNO = 9;
function torrePesi(ctx, a, base, altezza, gira, sollevo, nome) {
  const { k } = ctx;
  const ax = assiGira(gira);
  const L = (x, y, z) => add([base[0], 0, base[1]], mul(ax[0], x), [0, y, 0], mul(ax[2], z));
  const max = altezza - 30 - (Y0 + PIASTRE * PASSO + 5);
  const su = Math.max(0, Math.min(max, sollevo));
  const g = gruppo(ctx, a, nome, L(0, altezza * 0.4, 0));
  k.scatola(g, 'telaio', L(0, 3, 0), [22, 3, 9], ax);
  k.cil(g, 'telaio', L(20, 3, 0), L(20, altezza, 0), 2.8);
  for (const dx of [-9, 9]) k.cil(g, 'cromo', L(dx, 6, 0), L(dx, altezza - 27, 0), 0.9);
  k.linea(g, 'cavo', [L(0, Y0 + PIASTRE * PASSO + 5 + su, 0), L(0, altezza - 4, 0)], 0.45);
  for (let i = 0; i < PIASTRE; i++) {
    const y = Y0 + i * PASSO + SPESS / 2 + (i >= PERNO ? su : 0);
    k.scatola(g, 'piastra', L(0, y, 0), [14, SPESS / 2, 6.5], ax, { piastra: i, sollevata: i >= PERNO });
  }
  k.scatola(g, 'telaio', L(0, Y0 + PIASTRE * PASSO + 2.4 + su, 0), [6, 2.4, 5], ax);
  const yp = Y0 + PERNO * PASSO + SPESS / 2 + su;
  k.cil(g, 'cromo', L(3, yp, 6.5), L(3, yp, 11), 0.7);
  k.cil(g, 'perno', L(3, yp, 10.5), L(3, yp, 14), 2.1, { perno: true });
  k.cil(g, 'telaio', L(-20, 3, 0), L(-20, altezza, 0), 2.8);
  k.cil(g, 'telaio', L(-22.5, altezza, 0), L(22.5, altezza, 0), 2.8);
  k.cil(g, 'telaio', L(-20, altezza - 26, 0), L(20, altezza - 26, 0), 1.6);
  return {
    ancore: { pacco: L(-14 * versoCamera(ctx, ax[0]), Y0 + 4 * PASSO, 6.5), perno: L(3, yp, 14) },
    solidi: [solido(L(0, altezza / 2, 0), [22, altezza / 2, 9], ax, nome)],
    cima: L(0, altezza, 0),
  };
}

function spostamento(a, ctx) {
  const ora = centroRif(a.segue, ctx.punti, 0), prima = centroRif(a.segue, ctx.inizio, 0);
  return len(sub(ora, prima)) * a.rapporto;
}

function disegnaPacco(a, ctx) {
  return torrePesi(ctx, a, a.base, a.altezza, a.gira, spostamento(a, ctx), 'pacco');
}

// Maniglia del cavo alle mani: restituisce il punto in cui si aggancia il cavo.
function disegnaManiglia(a, ctx, verso) {
  const { k, cam, punti } = ctx;
  const Gs = punti.lati[1].G, Gd = punti.lati[-1].G;
  const m = mix(Gs, Gd, 0.5);
  const dMani = Math.min(cam.prof(Gs), cam.prof(Gd));
  const g = gruppo(ctx, a, 'maniglia', m, dMani - cam.prof(m) - 0.4);
  if (a.maniglia === 'sbarra') {
    const dir = nrm(sub(Gs, Gd));
    const fuori = len(sub(Gs, Gd)) / 2 + 16;
    k.cil(g, 'cromo', add(m, mul(dir, -fuori)), add(m, mul(dir, fuori)), 1.4);
    for (const [G, v] of [[Gs, 1], [Gd, -1]]) k.cil(g, 'impugnatura', add(G, mul(dir, -6 * v)), add(G, mul(dir, 7 * v)), 1.95);
    k.corpo(g, 'cromo', [[add(m, mul(verso, 1.8)), 1.5]], { asse: false });
    return add(m, mul(verso, 2.6));
  }
  if (a.maniglia === 'triangolo') {
    const apice = add(m, mul(verso, 15));
    for (const s of [1, -1]) {
      const l = punti.lati[s];
      const ax = l.presa;
      const e1 = add(l.G, mul(ax, 6.5)), e2 = add(l.G, mul(ax, -6.5));
      k.cil(g, 'impugnatura', e1, e2, 1.9);
      k.cil(g, 'cromo', e1, apice, 1.1);
      k.cil(g, 'cromo', e2, apice, 1.1);
    }
    k.corpo(g, 'cromo', [[apice, 1.6]], { asse: false });
    return apice;
  }
  if (a.maniglia === 'corda') {
    const apice = add(m, mul(verso, 12));
    for (const G of [Gs, Gd]) {
      const giu = nrm(sub(G, apice));
      k.linea(g, 'impugnatura', [apice, G, add(G, mul(giu, 5))], 1.1);
      k.corpo(g, 'impugnatura', [[add(G, mul(giu, 6.5)), 2.3]], { asse: false });
    }
    k.corpo(g, 'cromo', [[apice, 1.6]], { asse: false });
    return apice;
  }
  return m;
}

function disegnaCavo(a, ctx) {
  const { k, cam } = ctx;
  const P = a.carrucola;
  const presa = centroRif(a.segue, ctx.punti, 0);
  const verso = nrm(sub(P, presa));
  const aggancio = a.segue === 'tra-le-mani' ? disegnaManiglia(a, ctx, verso) : presa;
  const ancore = { carrucola: add(P, [0, -3, 0]), maniglia: aggancio };
  const solidi = [];
  // Torre: montante dietro la carrucola e pacco pesi che sale quanto si allunga il cavo.
  if (a.torre) {
    const presa0 = centroRif(a.segue, ctx.inizio, 0);
    const allunga = (len(sub(P, presa)) - len(sub(P, presa0))) * a.rapporto;
    const t = torrePesi(ctx, a, a.torre, a.altezza, 0, allunga, 'torre');
    Object.assign(ancore, { pacco: t.ancore.pacco, perno: t.ancore.perno });
    solidi.push(...t.solidi);
    const piede = [P[0], 0, P[2]];
    const gm = gruppo(ctx, a, 'montante', mix(piede, P, 0.5), -2);
    const cimaM = [P[0], Math.max(P[1] + 10, 30), P[2]];
    k.cil(gm, 'telaio', [P[0], 2, P[2]], cimaM, 3);
    if (Math.hypot(P[0] - a.torre[0], P[2] - a.torre[1]) > 30) {
      // Trave che porta il cavo dalla torre al montante.
      const y = Math.max(cimaM[1], 40);
      k.cil(gm, 'telaio', [a.torre[0], Math.min(a.altezza, y), a.torre[1]], [P[0], y, P[2]], 2.4);
      if (y > cimaM[1]) k.cil(gm, 'telaio', cimaM, [P[0], y, P[2]], 3);
    }
  }
  // Carrucola nel piano del cavo, e il cavo fino alla maniglia.
  const asse = len(cross(verso, UP)) > 0.05 ? nrm(cross(verso, UP)) : X;
  const gp = gruppo(ctx, a, 'carrucola', P, 0.5);
  k.disco(gp, 'carrucola', P, asse, 5);
  k.scatola(gp, 'telaio', add(P, mul(nrm(cross(asse, verso)), -6)), [3, 3, 2.8], [asse, nrm(cross(asse, verso)), verso].map((v) => v));
  const dAgg = cam.prof(aggancio);
  const gl = gruppo(ctx, a, 'cavo', mix(P, aggancio, 0.5), Math.min(0, dAgg - cam.prof(mix(P, aggancio, 0.5)) - 0.6));
  k.linea(gl, 'cavo', [add(P, mul(verso, -0.5)), aggancio], 0.45);
  ancore.cavo = mix(P, aggancio, 0.45);
  return { ancore, solidi };
}

// Manubrio: manico in mano, un disco per parte; il disco vicino copre il pugno, quello lontano gli passa dietro.
function unManubrio(ctx, a, centro, asse, nome) {
  const { k, cam } = ctx;
  const manico = 6.2, disco = 5.2;
  const gm = gruppo(ctx, a, nome + 'm', centro, -0.1);
  k.cil(gm, 'cromo', add(centro, mul(asse, -manico)), add(centro, mul(asse, manico)), 1.5);
  for (const v of [-1, 1]) {
    const p = add(centro, mul(asse, v * manico)), q = add(centro, mul(asse, v * (manico + disco)));
    const vicino = dot(mul(asse, v), cam.w) > 0;
    const gd = gruppo(ctx, a, `${nome}d${v}`, mix(p, q, 0.5), vicino ? 3 : -3);
    k.cil(gd, 'manubrio', p, q, a.disco);
  }
}

function disegnaManubrio(a, ctx) {
  const { punti, cam } = ctx;
  const ancore = {};
  if (a.presa === 'mani') {
    for (const s of [1, -1]) unManubrio(ctx, a, punti.lati[s].G, punti.lati[s].presa, s > 0 ? 'ms' : 'md');
    const s0 = dot(punti.lat, cam.w) > 0 ? 1 : -1;
    const l = punti.lati[s0];
    const v = dot(l.presa, cam.w) > 0 ? 1 : -1;
    ancore.manubrio = add(l.G, mul(l.presa, v * 9), [0, a.disco * 0.7, 0]);
  } else {
    const asse = nrm(a.asse);
    const c = add(mix(punti.lati[1].G, punti.lati[-1].G, 0.5), mul(asse, a.sposta));
    unManubrio(ctx, a, c, asse, 'mc');
    const v = dot(asse, cam.w) > 0 ? 1 : -1;
    ancore.manubrio = add(c, mul(asse, v * 9));
  }
  return { ancore, solidi: [] };
}

function disegnaBilanciere(a, ctx) {
  const { k, cam, punti } = ctx;
  const Gs = punti.lati[1].G, Gd = punti.lati[-1].G;
  const c = mix(Gs, Gd, 0.5);
  const dir = len(sub(Gs, Gd)) > 1 ? nrm(sub(Gs, Gd)) : X;
  const g = gruppo(ctx, a, 'bilanciere', c, -0.1);
  k.cil(g, 'cromo', add(c, mul(dir, -75)), add(c, mul(dir, 75)), 1.4);
  for (const v of [-1, 1]) {
    const vicino = dot(mul(dir, v), cam.w) > 0;
    const gd = gruppo(ctx, a, `bil${v}`, add(c, mul(dir, v * 56)), vicino ? 3 : -3);
    k.cil(gd, 'cromo', add(c, mul(dir, v * 44)), add(c, mul(dir, v * 48)), 2.6);
    k.cil(gd, 'manubrio', add(c, mul(dir, v * 49)), add(c, mul(dir, v * 55)), a.dischi);
  }
  const v = dot(dir, cam.w) > 0 ? 1 : -1;
  return { ancore: { bilanciere: add(c, mul(dir, v * 58), [0, a.dischi * 0.6, 0]) }, solidi: [] };
}

function disegnaManiglie(a, ctx) {
  const { k, cam, punti } = ctx;
  const ancore = {};
  const s0 = dot(punti.lat, cam.w) > 0 ? 1 : -1;
  for (const s of [1, -1]) {
    const l = punti.lati[s];
    const perno = [a.perno[0] * s, a.perno[1], a.perno[2]];
    const ax = l.presa;
    const e1 = add(l.G, mul(ax, a.lunghezza / 2)), e2 = add(l.G, mul(ax, -a.lunghezza / 2));
    const vicina = len(sub(e1, perno)) < len(sub(e2, perno)) ? e1 : e2;
    const gl = gruppo(ctx, a, `leva${s}`, mix(perno, vicina, 0.5), -0.3);
    k.cil(gl, 'telaio', perno, vicina, 2.2);
    k.corpo(gl, 'telaio', [[perno, 3.2]], { asse: false });
    const gi = gruppo(ctx, a, `impugnatura${s}`, l.G, -0.1);
    k.cil(gi, 'impugnatura', e1, e2, 1.9);
    if (s === s0) { ancore.maniglia = vicina === e1 ? e2 : e1; ancore.perno = perno; }
  }
  return { ancore, solidi: [] };
}

function disegnaCuscinetto(a, ctx) {
  const { k, cam } = ctx;
  const pt = a.fisso ? ctx.inizio : ctx.punti;
  const ancore = {};
  const solidi = [];
  // Asse del rullo: di serie di lato (attraverso le gambe).
  const asseDi = () => (a.asse ? nrm(a.asse) : pt.lat);
  let pezzi;
  if (a.posizione) {
    pezzi = [{ c: a.posizione, ax: asseDi(), L: a.lunghezza || 30 }];
  } else if (a.unico) {
    const pts = puntiRiferimento(a.segue, pt, a.raggio);
    const c = media(...pts.map((x) => x.p));
    const ax = asseDi();
    const larg = pts.length > 1 ? Math.abs(dot(sub(pts[0].p, pts[1].p), ax)) : 0;
    pezzi = [{ c, ax, L: a.lunghezza || larg + 24 }];
  } else {
    pezzi = puntiRiferimento(a.segue, pt, a.raggio).map(({ p, s }) => ({ c: p, ax: a.asse ? nrm(a.asse) : (a.segue === 'ginocchia-fuori' ? nrm(sub(pt.lati[s].K, pt.lati[s].Hj)) : pt.lat), L: a.lunghezza || 14, s }));
  }
  const s0 = dot(pt.lat, cam.w) > 0 ? 1 : -1;
  pezzi.forEach((pz, i) => {
    const e1 = add(pz.c, mul(pz.ax, -pz.L / 2)), e2 = add(pz.c, mul(pz.ax, pz.L / 2));
    const g = gruppo(ctx, a, `cuscinetto${i}`, pz.c, 0.5);
    k.cil(g, 'cromo', add(e1, mul(pz.ax, -1.5)), add(e2, mul(pz.ax, 1.5)), 1.4);
    k.cil(g, 'rullo', e1, e2, a.raggio);
    if (a.fisso || a.posizione) {
      const v1 = nrm(cross(pz.ax, Math.abs(pz.ax[1]) < 0.9 ? UP : X));
      solidi.push(solido(pz.c, [pz.L / 2, a.raggio * 0.8, a.raggio * 0.8], [pz.ax, v1, cross(pz.ax, v1)], a.id || 'cuscinetto'));
    }
    if (pz.s === undefined || pz.s === s0) {
      const v = dot(pz.ax, cam.w) > 0 ? 1 : -1;
      ancore.cuscinetto = add(pz.c, mul(pz.ax, v * pz.L * 0.42), [0, a.raggio * 0.5, 0]);
    }
  });
  // Leva dal perno all'estremità del rullo, dal lato scelto.
  if (a.perno && pezzi.length) {
    const lato = a.lato === 'sinistro' ? 1 : -1;
    const pz = pezzi[0];
    const v = dot(pz.ax, mul(ctx.punti.lat, lato)) >= 0 ? 1 : -1;
    const fine = add(pz.c, mul(pz.ax, v * (pz.L / 2 + 2.5)));
    let perno;
    if (a.perno === 'ginocchia') {
      const K = ctx.inizio.lati[lato].K;
      perno = add(K, mul(ctx.inizio.lat, lato * (Math.abs(dot(sub(fine, K), ctx.inizio.lat)))));
    } else perno = a.perno;
    const gl = gruppo(ctx, a, 'leva', mix(perno, fine, 0.5), 0.3);
    k.cil(gl, 'telaio', perno, fine, 2.2);
    k.corpo(gl, 'telaio', [[perno, 3.6]], { asse: false });
    k.cil(gl, 'perno', add(perno, mul(pz.ax, v * 1)), add(perno, mul(pz.ax, v * 4)), 1.6, { perno: true });
    ancore.perno = perno;
  }
  return { ancore, solidi };
}

function disegnaPedana(a, ctx) {
  const { k } = ctx;
  let c, n;
  if (a.segue) {
    const pt = a.fisso ? ctx.inizio : ctx.punti;
    const giu = nrm(add(pt.lati[1].giu, pt.lati[-1].giu));
    n = mul(giu, -1);
    c = add(media(pt.lati[1].pianta, pt.lati[-1].pianta), mul(giu, a.spessore / 2));
  } else {
    n = nrm(a.normale);
    c = a.centro;
  }
  const lat = len(cross(n, X)) > 0.1 ? X : Z;
  const v = nrm(cross(n, lat));
  const e = nrm(cross(v, n));
  const ax = [e, v, n];
  const h = [a.larghezza / 2, a.altezza / 2, a.spessore / 2];
  const g = gruppo(ctx, a, 'pedana', c, -0.5);
  k.scatola(g, 'piastra', c, h, ax);
  const fissa = !a.segue || a.fisso;
  return {
    ancore: { pedana: add(c, mul(e, versoCamera(ctx, e) * h[0] * 0.7), mul(v, h[1] * 0.5)) },
    solidi: fissa ? [solido(c, h, ax, a.id || 'pedana')] : [],
  };
}

const DISEGNA = {
  tappetino: disegnaTappetino, panca: disegnaPanca, sedile: disegnaSedile, tubo: disegnaTubo, blocco: disegnaBlocco,
  'pacco-pesi': disegnaPacco, cavo: disegnaCavo, manubrio: disegnaManubrio, bilanciere: disegnaBilanciere,
  maniglie: disegnaManiglie, cuscinetto: disegnaCuscinetto, pedana: disegnaPedana,
};

// Disegna l'attrezzo (già completato) e restituisce { ancore: { parte: [x,y,z] }, solidi: [...] }.
// ctx = { k, cam, punti (posa di adesso), inizio (posa a t = 0), prefisso }.
export function disegnaAttrezzo(a, ctx) {
  return DISEGNA[a.tipo](a, ctx);
}

export { vettore };
