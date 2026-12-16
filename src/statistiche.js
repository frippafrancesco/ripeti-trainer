// Statistiche sullo storico. Modulo puro.
// Nelle serie `kg` è il carico (o la zavorra per il corpo libero, 0 se non c'è).
// Massimale stimato e record di carico contano solo le serie con kg > 0; per il corpo libero
// (kg = 0) contano le ripetizioni migliori.
import { chiaveGiorno } from './formato.js';
import { trovaEsercizio } from './catalogo.js';
import { perManubrio } from './progressione.js';

export function epley(kg, reps) {
  if (!(kg > 0) || !(reps > 0)) return null;
  return kg * (1 + reps / 30);
}

const n = (x) => Math.max(0, Number(x) || 0);

// Chili sollevati. Con il catalogo, un carico «per manubrio» conta tutti e due i manubri; senza catalogo
// (o per un esercizio che non c'è più) vale il carico scritto nella serie.
export function volume(seduta, catalogo = null) {
  let t = 0;
  for (const e of seduta?.esercizi ?? []) {
    const fattore = catalogo && perManubrio(trovaEsercizio(e.esercizioId, catalogo)) ? 2 : 1;
    for (const s of e.serie ?? []) t += n(s.kg) * n(s.reps) * fattore;
  }
  return Math.round(t * 100) / 100;
}

export function ripetizioniTotali(seduta) {
  let t = 0;
  for (const e of seduta?.esercizi ?? []) for (const s of e.serie ?? []) t += n(s.reps);
  return t;
}

export function serieTotali(seduta) {
  let t = 0;
  for (const e of seduta?.esercizi ?? []) t += (e.serie ?? []).length;
  return t;
}

// Chiave del giorno (AAAA-MM-GG, ora locale) di una voce dello storico: `fine ?? inizio`.
export function chiaveVoce(voce) {
  const d = new Date(voce?.fine ?? voce?.inizio);
  return Number.isNaN(d.getTime()) ? null : chiaveGiorno(d);
}

function tempoVoce(voce) {
  const t = new Date(voce?.fine ?? voce?.inizio).getTime();
  return Number.isNaN(t) ? 0 : t;
}

// Voci in ordine cronologico (le uguali restano nell'ordine originale).
function ordinato(storico) {
  return (storico ?? [])
    .map((v, i) => ({ v, i, t: tempoVoce(v) }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map((x) => x.v);
}

function serieDi(voce, id) {
  return (voce.esercizi ?? []).filter((e) => e.esercizioId === id).flatMap((e) => e.serie ?? []);
}

// Una riga per seduta in cui l'esercizio compare, dalla più vecchia alla più recente.
export function storiaEsercizio(storico, id) {
  const righe = [];
  for (const voce of ordinato(storico)) {
    const serie = serieDi(voce, id);
    if (!serie.length) continue;
    let migliorKg = 0;
    let migliorReps = 0;
    let massimale = null;
    for (const s of serie) {
      migliorKg = Math.max(migliorKg, n(s.kg));
      migliorReps = Math.max(migliorReps, n(s.reps));
      const m = epley(n(s.kg), n(s.reps));
      if (m !== null && (massimale === null || m > massimale)) massimale = m;
    }
    righe.push({ chiave: chiaveVoce(voce), migliorKg, migliorReps, massimale });
  }
  return righe;
}

// Record per esercizio: massimo carico (serie con kg > 0) e massimo di ripetizioni a corpo libero (kg = 0).
// A parità vale la prima volta in cui il valore è stato raggiunto.
export function record(storico) {
  const per = new Map();
  for (const voce of ordinato(storico)) {
    const chiave = chiaveVoce(voce);
    for (const e of voce.esercizi ?? []) {
      for (const s of e.serie ?? []) {
        const tipo = n(s.kg) > 0 ? 'carico' : 'ripetizioni';
        const valore = tipo === 'carico' ? n(s.kg) : n(s.reps);
        if (valore <= 0) continue;
        const k = `${e.esercizioId}|${tipo}`;
        const att = per.get(k);
        if (!att || valore > att.valore) per.set(k, { esercizioId: e.esercizioId, tipo, valore, chiave });
      }
    }
  }
  return [...per.values()];
}

// Record che `seduta` batte rispetto a `storicoPrima`. La prima volta che si fa un esercizio non è un record.
export function recordBattuti(storicoPrima, seduta) {
  const prima = new Map(record(storicoPrima).map((r) => [`${r.esercizioId}|${r.tipo}`, r]));
  return record([seduta]).filter((r) => {
    const p = prima.get(`${r.esercizioId}|${r.tipo}`);
    return p && r.valore > p.valore;
  });
}

// Una riga per esercizio fatto: sedute, ultima data, miglior serie con carico, migliori ripetizioni, massimale.
export function elencoEsercizi(storico) {
  const per = new Map();
  for (const voce of ordinato(storico)) {
    const chiave = chiaveVoce(voce);
    const visti = new Set();
    for (const e of voce.esercizi ?? []) {
      let r = per.get(e.esercizioId);
      if (!r) {
        r = { esercizioId: e.esercizioId, sedute: 0, ultimaChiave: chiave, migliore: null, migliorReps: 0, massimale: null };
        per.set(e.esercizioId, r);
      }
      if (!visti.has(e.esercizioId)) { r.sedute += 1; visti.add(e.esercizioId); }
      r.ultimaChiave = chiave;
      for (const s of e.serie ?? []) {
        r.migliorReps = Math.max(r.migliorReps, n(s.reps));
        const m = epley(n(s.kg), n(s.reps));
        if (m !== null && (r.massimale === null || m > r.massimale)) {
          r.massimale = m;
          r.migliore = { kg: n(s.kg), reps: n(s.reps) };
        }
      }
    }
  }
  return [...per.values()].sort((a, b) => (a.ultimaChiave < b.ultimaChiave ? 1 : a.ultimaChiave > b.ultimaChiave ? -1 : 0));
}

// Volume delle sedute iniziate da `da` (incluso) a `a` (escluso), chiavi AAAA-MM-GG; `catalogo` come in `volume`.
export function volumeTra(storico, da, a, catalogo = null) {
  let t = 0;
  for (const voce of storico ?? []) {
    const k = chiaveVoce(voce);
    if (k && k >= da && k < a) t += volume(voce, catalogo);
  }
  return Math.round(t * 100) / 100;
}
