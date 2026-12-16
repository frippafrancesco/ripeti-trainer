// Dati dell'app: un solo oggetto in localStorage, con migrazioni e copia di sicurezza.
import { chiaveGiorno } from './formato.js';
import { profiloValido } from './profilo.js';
import { applicaSicurezza } from './accesso.js';

export const APP = 'ripeti-trainer';
export const CHIAVE = 'ripeti-trainer.v1';
export const VERSIONE = 1;
const CHIAVE_ROVINATO = CHIAVE + '.rovinato';

export function statoVuoto() {
  return {
    app: APP,
    versione: VERSIONE,
    profilo: null,
    sicurezza: null,
    piano: null,
    storico: [],
    carichi: {},
    inCorso: null,
    conservazione: { chiestaIl: null, concessa: null },
    impostazioni: { voce: true, schermoAcceso: true },
  };
}

const eOggetto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

// Salti di versione: una funzione per ogni salto (da N a N+1). Per ora nessuno.
const MIGRAZIONI = {};

const FASI = ['prepara', 'conto', 'serie', 'giudizio', 'recupero', 'fine'];
const dataValida = (x) => (typeof x === 'string' || typeof x === 'number') && Number.isFinite(new Date(x).getTime());
const numero = (x) => x === undefined || x === null || Number.isFinite(Number(x));
const serieValida = (s) => eOggetto(s) && numero(s.reps) && numero(s.kg);
const esercizioValido = (e) => eOggetto(e) && typeof e.esercizioId === 'string' && Array.isArray(e.serie) && e.serie.every(serieValida);
const sedutaFattaValida = (v) => eOggetto(v) && dataValida(v.inizio) && Array.isArray(v.esercizi) && v.esercizi.every(esercizioValido);
const finito = (n) => typeof n === 'number' && Number.isFinite(n);
const slotInCorsoValido = (x) => eOggetto(x) && ['serie', 'repMin', 'repMax', 'recupero'].every((k) => finito(x[k]));
// provatoId è assente nelle sedute salvate prima della correzione: stringa, null o assente.
const esercizioInCorsoValido = (e) => esercizioValido(e) && slotInCorsoValido(e.slot)
  && (e.provatoId === undefined || e.provatoId === null || typeof e.provatoId === 'string');
const inCorsoValido = (c) => eOggetto(c) && dataValida(c.inizio) && Array.isArray(c.esercizi) && c.esercizi.length > 0
  && Number.isInteger(c.indice) && c.indice >= 0 && c.indice < c.esercizi.length
  && c.esercizi.every(esercizioInCorsoValido)
  && FASI.includes(c.fase);
const CHIAVI_PERICOLOSE = ['__proto__', 'constructor', 'prototype'];
const pianoValido = (p) => eOggetto(p) && Array.isArray(p.sedute)
  && p.sedute.every((s) => eOggetto(s) && typeof s.id === 'string' && Array.isArray(s.slot) && s.slot.every((x) => eOggetto(x) && typeof x.esercizioId === 'string'));
const SICUREZZA_BOOL = ['maggiorenne', 'cuore', 'petto', 'gravidanza', 'medico'];
const sicurezzaValida = (s) => eOggetto(s) && SICUREZZA_BOOL.every((k) => typeof s[k] === 'boolean');
const caricoValido = (v) => eOggetto(v) && 'valore' in v && (v.valore === null || typeof v.valore === 'string'
  || (typeof v.valore === 'number' && Number.isFinite(v.valore)));
const conservazioneValida = (c) => eOggetto(c) && (c.concessa === null || typeof c.concessa === 'boolean');

// Copia pulita di una conservazione (solo le chiavi note); illeggibile o assente → vuota.
function conservazioneDa(c) {
  const fuori = { ...statoVuoto().conservazione };
  if (!conservazioneValida(c)) return fuori;
  if (typeof c.chiestaIl === 'string') fuori.chiestaIl = c.chiestaIl;
  if (c.concessa === true || c.concessa === false) fuori.concessa = c.concessa;
  return fuori;
}

// Toglie le parti che le schermate non saprebbero leggere (file modificati a mano, dati vecchi).
// Le parti valide restano identiche. `tolti` conta quante parti sono state scartate.
function pulisci(o) {
  let tolti = 0;
  const storico = Array.isArray(o.storico) ? o.storico.filter((v) => sedutaFattaValida(v) || (tolti++, false)) : (o.storico === undefined ? [] : (tolti++, []));
  const carichi = {};
  if (eOggetto(o.carichi)) {
    for (const [k, v] of Object.entries(o.carichi)) {
      if (CHIAVI_PERICOLOSE.includes(k)) { tolti++; continue; }
      if (caricoValido(v)) carichi[k] = v; else tolti++;
    }
  } else if (o.carichi !== undefined) tolti++;
  const scegli = (valore, valido) => {
    if (valore === undefined || valore === null) return null;
    if (valido(valore)) return valore;
    tolti++;
    return null;
  };
  return {
    stato: {
      profilo: scegli(o.profilo, profiloValido),
      sicurezza: scegli(o.sicurezza, sicurezzaValida),
      piano: scegli(o.piano, pianoValido),
      inCorso: scegli(o.inCorso, inCorsoValido),
      storico,
      carichi,
    },
    tolti,
  };
}

export function migra(obj) {
  return migraConEsito(obj).stato;
}

// Come `migra`, ma dice anche quante parti illeggibili ha scartato.
export function migraConEsito(obj) {
  if (!eOggetto(obj)) throw new Error('Dati non validi');
  if (typeof obj.versione !== 'number' || !Number.isFinite(obj.versione)) throw new Error('Versione mancante');
  if (obj.versione > VERSIONE) throw new Error('Dati di una versione più recente');
  let o = obj;
  while (o.versione < VERSIONE) {
    const passo = MIGRAZIONI[o.versione];
    if (!passo) throw new Error('Versione dei dati non supportata');
    o = passo(o);
  }
  const base = statoVuoto();
  const { stato, tolti } = pulisci(o);
  // Solo chiavi note, anche dentro conservazione e impostazioni: niente di ignoto entra nello stato.
  const conservazione = conservazioneDa(o.conservazione);
  const imp = eOggetto(o.impostazioni) ? o.impostazioni : {};
  const impostazioni = { ...base.impostazioni };
  for (const k of Object.keys(base.impostazioni)) {
    if (Object.prototype.hasOwnProperty.call(imp, k) && typeof imp[k] === typeof base.impostazioni[k]) impostazioni[k] = imp[k];
  }
  const extra = Number.isFinite(o.modificatoIl) ? { modificatoIl: o.modificatoIl } : {};
  return {
    stato: {
      ...base,
      ...stato,
      ...extra,
      app: APP,
      versione: VERSIONE,
      conservazione,
      impostazioni,
    },
    tolti,
  };
}

export function carica(storage = globalThis.localStorage) {
  let testo = null;
  try { testo = storage.getItem(CHIAVE); } catch { return { stato: statoVuoto(), rovinato: false }; }
  if (testo === null || testo === undefined) return { stato: statoVuoto(), rovinato: false };
  try {
    const { stato, tolti } = migraConEsito(JSON.parse(testo));
    // Qualche parte illeggibile è stata scartata: l'originale resta da parte, come per i dati rovinati.
    if (tolti > 0) { try { storage.setItem(CHIAVE_ROVINATO, testo); } catch { /* pazienza */ } }
    return { stato, rovinato: false, riparato: tolti > 0 };
  } catch {
    try { storage.setItem(CHIAVE_ROVINATO, testo); } catch { /* spazio finito: pazienza */ }
    return { stato: statoVuoto(), rovinato: true };
  }
}

// Restituisce false se il telefono non ha salvato (memoria piena o negata).
export function salva(stato, storage = globalThis.localStorage) {
  try { storage.setItem(CHIAVE, JSON.stringify(stato)); return true; } catch { return false; }
}

export function esporta(stato) {
  return JSON.stringify(stato, null, 2);
}

export function nomeFileEsportazione(date) {
  return `ripeti-trainer-${chiaveGiorno(date)}.json`;
}

// `conservazioneAttuale` è quella del telefono su cui si importa: la copia non la porta con sé (dice cosa
// ha concesso un altro telefono). Se manca resta vuota, così la conservazione si chiede di nuovo.
export function importa(testo, conservazioneAttuale = null) {
  let obj;
  try { obj = JSON.parse(testo); } catch { return { ok: false, errore: 'Il file non è una copia di Ripeti.' }; }
  if (!eOggetto(obj) || typeof obj.versione !== 'number') {
    return { ok: false, errore: 'Il file non è una copia di Ripeti.' };
  }
  if (obj.app !== APP) {
    return { ok: false, errore: 'Questa copia viene dalla prima versione di Ripeti: qui non si può importare.' };
  }
  if (obj.versione > VERSIONE) {
    return { ok: false, errore: 'La copia viene da una versione più recente dell\'app' };
  }
  if (obj.storico !== undefined && !Array.isArray(obj.storico)) {
    return { ok: false, errore: 'La copia è rovinata: lo storico non è valido' };
  }
  if (obj.carichi !== undefined && !eOggetto(obj.carichi)) {
    return { ok: false, errore: 'La copia è rovinata: i carichi non sono validi' };
  }
  // Un profilo o una sicurezza illeggibili non si scartano in silenzio: la copia si rifiuta e i dati attuali restano.
  if (obj.profilo != null && !profiloValido(obj.profilo)) {
    return { ok: false, errore: 'La copia è rovinata: il profilo non è valido' };
  }
  if (obj.sicurezza != null && !sicurezzaValida(obj.sicurezza)) {
    return { ok: false, errore: 'La copia è rovinata: le risposte di sicurezza non sono valide' };
  }
  for (const campo of ['profilo', 'sicurezza', 'piano', 'inCorso']) {
    if (obj[campo] !== undefined && obj[campo] !== null && !eOggetto(obj[campo])) {
      return { ok: false, errore: `La copia è rovinata: «${campo}» non è valido` };
    }
  }
  if (obj.impostazioni !== undefined && !eOggetto(obj.impostazioni)) {
    return { ok: false, errore: 'La copia è rovinata: le impostazioni non sono valide' };
  }
  try {
    const { stato, tolti } = migraConEsito(obj);
    // Come l'accoglienza: con la sicurezza non a posto non resta una scheda né una seduta; carichi e storico sì.
    applicaSicurezza(stato);
    stato.conservazione = conservazioneDa(conservazioneAttuale);
    return { ok: true, stato, tolti };
  } catch (e) {
    return { ok: false, errore: 'La copia non si può leggere: ' + e.message };
  }
}

// Testo sotto «Dati sul telefono»: dice se il telefono conserva i dati e cosa fare se non è così.
export function testoConservazione(concessa, installata) {
  if (concessa === true) {
    const base = 'Il telefono conserva i dati di Ripeti: non li cancella da solo quando serve spazio.';
    // Sull'iPhone i dati di un sito non aperto per una settimana possono sparire comunque: dalla Home no.
    return installata ? base : `${base} Aggiungi comunque l'app alla schermata Home: è il modo più sicuro per non perderli.`;
  }
  if (installata) return 'Il telefono potrebbe cancellare i dati se serve spazio: esporta una copia ogni tanto.';
  return 'Il telefono potrebbe cancellare i dati se serve spazio. Aggiungi l\'app alla schermata Home ed esporta una copia ogni tanto.';
}
