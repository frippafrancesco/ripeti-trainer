// Voce del telefono: clip registrate (per ora nessuna) con la sintesi di sistema come riserva, e schermo acceso.
// Nessuna funzione è indispensabile: se il telefono non sa farlo, la promessa di parla() si risolve comunque.

import { FRASI } from './frasi.js';

// Tempi di sicurezza (ms): alcuni browser non mandano mai «end».
export const ATTESA_INIZIO_MS = 12000; // sintesi: prima che la frase cominci
export const ATTESA_FINE_BASE_MS = 1500; // sintesi: dopo l'inizio, base...
export const ATTESA_PER_CARATTERE_MS = 110; // ...più questo per ogni carattere
export const ATTESA_CLIP_MS = 20000; // clip registrata

const synth = 'speechSynthesis' in globalThis ? globalThis.speechSynthesis : null;
const Utter = globalThis.SpeechSynthesisUtterance || null;

const osservatori = new Set();
export function osserva(fn) { osservatori.add(fn); return () => osservatori.delete(fn); }
function notifica() { for (const fn of osservatori) { try { fn(); } catch { /* un osservatore rotto non ferma gli altri */ } } }

export const voce = {
  sintesi: !!(synth && Utter),
  disponibile: !!(synth && Utter) || typeof Audio !== 'undefined',
  attiva: true,
  parlando: false,
  vociItaliane: [],
  scelta: null,
  ultimaChiave: '',
  ultimaVia: '', // 'clip' o 'sintesi'
};

// Clip registrate: audio/elenco.json contiene le chiavi per cui esiste audio/<chiave>.mp3.
export const clip = { chiavi: new Set(), caricato: false };
try {
  fetch(new URL('audio/elenco.json', import.meta.url), { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : []))
    .then((a) => { if (Array.isArray(a)) for (const k of a) clip.chiavi.add(String(k)); })
    .catch(() => { /* senza elenco, parla la sintesi */ })
    .finally(() => { clip.caricato = true; notifica(); });
} catch { clip.caricato = true; }

const audio = typeof Audio !== 'undefined' ? new Audio() : null;
if (audio) { audio.preload = 'auto'; audio.setAttribute('playsinline', ''); }
// WAV vuoto: serve a «sbloccare» l'elemento audio dentro il primo tocco, come vuole iOS.
const SILENZIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

function caricaVoci() {
  if (!synth) return;
  let tutte = [];
  try { tutte = synth.getVoices() || []; } catch { tutte = []; }
  voce.vociItaliane = tutte.filter((v) => /^it([-_]|$)/i.test(v.lang || ''));
  // Le voci «giocattolo» di Apple (Eddy, Flo, Grandma, Rocko…) suonano robotiche: vanno in fondo.
  const giocattolo = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|nonna|nonno)\b/i;
  const punti = (v) => (/^it[-_]IT$/i.test(v.lang) ? 4 : 0)
    + (/premium|enhanced|migliorata|siri/i.test(v.name) ? 10 : 0)
    + (/neural|natural|avanzat/i.test(v.name) ? 3 : 0)
    + (/alice|federica|luca|paola|emma|google/i.test(v.name) ? 2 : 0)
    + (v.localService ? 1 : 0)
    - (giocattolo.test(v.name) ? 10 : 0);
  voce.scelta = voce.vociItaliane.slice().sort((a, b) => punti(b) - punti(a))[0] || null;
  notifica();
}
if (synth) {
  caricaVoci();
  if (synth.addEventListener) synth.addEventListener('voiceschanged', caricaVoci);
  else synth.onvoiceschanged = caricaVoci;
}
export function ricaricaVoci() { caricaVoci(); }

// Da chiamare dentro un tocco: su iPhone voce e clip partono solo dopo un gesto dell'utente.
let sbloccato = false;
export function sblocca() {
  if (sbloccato) return; // una volta sola: un secondo sblocco non deve troncare una frase in corso
  sbloccato = true;
  if (audio) {
    try {
      audio.src = SILENZIO;
      const p = audio.play();
      if (p && p.catch) p.catch(() => { /* pazienza */ });
    } catch { /* niente */ }
  }
  if (!synth || !Utter) return;
  try {
    caricaVoci();
    const u = new Utter(' ');
    u.volume = 0;
    u.lang = 'it-IT';
    synth.speak(u);
  } catch { /* niente voce: pazienza */ }
}

// Una sola frase alla volta: la nuova interrompe la precedente.
let corrente = null;

function chiudi(me) {
  if (me.chiuso) return;
  me.chiuso = true;
  clearTimeout(me.t);
  if (corrente === me) {
    corrente = null;
    voce.parlando = false;
    notifica();
  }
  me.risolvi();
}

function interrompi() {
  const c = corrente;
  // Ferma sempre: il timer di sicurezza può aver chiuso la frase mentre la voce parla ancora.
  if (audio) { try { audio.onended = null; audio.onerror = null; audio.pause(); } catch { /* niente */ } }
  if (synth) { try { synth.cancel(); } catch { /* niente */ } }
  if (c) chiudi(c);
}

function viaSintesi(me, testo) {
  if (me.chiuso || corrente !== me) return;
  voce.ultimaVia = 'sintesi';
  if (!voce.sintesi) { chiudi(me); return; }
  try {
    const u = new Utter(testo);
    u.lang = 'it-IT';
    if (voce.scelta) u.voice = voce.scelta;
    u.rate = 1;
    u.pitch = 1;
    clearTimeout(me.t);
    // Rete di sicurezza: alcuni browser non mandano «end». Prima dell'inizio aspetto di più.
    me.t = setTimeout(() => chiudi(me), ATTESA_INIZIO_MS);
    u.onstart = () => { clearTimeout(me.t); me.t = setTimeout(() => chiudi(me), ATTESA_FINE_BASE_MS + testo.length * ATTESA_PER_CARATTERE_MS); };
    u.onend = () => chiudi(me);
    u.onerror = () => chiudi(me);
    if (synth.paused) synth.resume();
    synth.speak(u);
  } catch { chiudi(me); }
}

function viaClip(me, chiave, testo) {
  voce.ultimaVia = 'clip';
  clearTimeout(me.t);
  me.t = setTimeout(() => chiudi(me), ATTESA_CLIP_MS);
  const riserva = () => {
    if (me.chiuso || corrente !== me) return;
    audio.onended = null; audio.onerror = null;
    viaSintesi(me, testo);
  };
  audio.onended = () => chiudi(me);
  audio.onerror = riserva;
  try {
    audio.src = new URL(`audio/${chiave}.mp3`, import.meta.url).href;
    const p = audio.play();
    if (p && p.catch) p.catch(riserva);
  } catch { riserva(); }
}

// parla('n3'): la chiave sta in frasi.js. Restituisce una promessa che si risolve a fine frase
// (anche se la frase viene interrotta da un'altra).
export function parla(chiave) {
  const testo = FRASI[chiave];
  if (!testo) { console.warn('Frase sconosciuta:', chiave); return Promise.resolve(); }
  if (!voce.attiva || !voce.disponibile) return Promise.resolve();
  interrompi();
  return new Promise((risolvi) => {
    const me = { chiave, risolvi, t: 0, chiuso: false };
    corrente = me;
    voce.parlando = true;
    voce.ultimaChiave = chiave;
    notifica();
    if (audio && clip.chiavi.has(chiave)) viaClip(me, chiave, testo);
    else viaSintesi(me, testo);
  });
}

export function silenzio() { interrompi(); }

export function impostaVoce(attiva) {
  voce.attiva = !!attiva;
  if (!voce.attiva) silenzio();
  notifica();
}

// ---------- Schermo acceso ----------

let bloccoSchermo = null;
let schermoVoluto = false;
let ascoltoVisibilita = false;
let richiestaInCorso = false;

async function chiediBlocco() {
  if (!schermoVoluto || bloccoSchermo || richiestaInCorso) return;
  richiestaInCorso = true;
  try {
    const s = await navigator.wakeLock.request('screen');
    if (!schermoVoluto) { // spento mentre la richiesta era in volo
      try { await s.release(); } catch { /* già rilasciato */ }
      return;
    }
    bloccoSchermo = s;
    s.addEventListener('release', () => {
      if (bloccoSchermo !== s) return; // una sentinella vecchia non tocca quella viva
      bloccoSchermo = null;
      if (schermoVoluto && document.visibilityState === 'visible') chiediBlocco();
    });
  } catch { /* senza blocco: lo schermo si spegne da solo */ } finally { richiestaInCorso = false; }
}

export function schermoAccesoDisponibile() {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

// Tiene lo schermo acceso; lo riprende quando la pagina torna visibile. Restituisce false dove non c'è.
export function schermoAcceso(attivo) {
  schermoVoluto = !!attivo;
  if (!schermoAccesoDisponibile()) return false;
  if (attivo) {
    if (!ascoltoVisibilita) {
      ascoltoVisibilita = true;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') chiediBlocco();
      });
    }
    chiediBlocco();
  } else if (bloccoSchermo) {
    const s = bloccoSchermo;
    bloccoSchermo = null;
    try { const p = s.release(); if (p && p.catch) p.catch(() => { /* già rilasciato */ }); } catch { /* idem */ }
  }
  return true;
}
