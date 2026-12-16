// Calendario: traguardo, prossima seduta, striscia, settimane di fila, durata stimata delle sedute.
// Modulo puro. Tutte le date sono in ora locale; le differenze in giorni si calcolano sui componenti
// (anno, mese, giorno) e non sui millisecondi, così il cambio dell'ora legale non sposta nulla.

const MS_GIORNO = 86400000;
const LETTERE = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

function due(n) { return String(n).padStart(2, '0'); }
function chiave(d) { return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`; }

function dalChiave(k) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k ?? ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function giorniTra(a, b) {
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / MS_GIORNO);
}

export function lunedi(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
}

function aggiungiGiorni(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

export function giorniAlTraguardo(profilo, oggi) {
  const t = dalChiave(profilo?.traguardo?.data);
  if (!t) return null;
  const g = giorniTra(oggi, t);
  return g < 0 ? null : g;
}

function dataDi(voce) {
  const t = new Date(voce.fine ?? voce.inizio);
  return Number.isNaN(t.getTime()) ? null : t;
}

export function prossimaSeduta(piano, storico) {
  const sedute = piano.sedute;
  let ultima = null;
  let tempo = -Infinity;
  for (const voce of storico ?? []) {
    const d = dataDi(voce);
    const t = d ? d.getTime() : -Infinity;
    if (t >= tempo) { tempo = t; ultima = voce; }
  }
  const idx = ultima ? sedute.findIndex((s) => s.id === ultima.sedutaId) : -1;
  return sedute[idx < 0 ? 0 : (idx + 1) % sedute.length];
}

function conteggiPerGiorno(storico) {
  const m = new Map();
  for (const voce of storico ?? []) {
    const d = dataDi(voce);
    if (!d) continue;
    const k = chiave(d);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export function fattoOggi(storico, oggi) {
  return conteggiPerGiorno(storico).has(chiave(oggi));
}

export function strisciaSettimana(profilo, storico, oggi) {
  const giorni = conteggiPerGiorno(storico);
  const inizio = lunedi(oggi);
  const previsti = profilo?.giorni ?? [];
  return LETTERE.map((lettera, i) => {
    const k = chiave(aggiungiGiorni(inizio, i));
    return { chiave: k, lettera, previsto: previsti.includes(i), fatto: giorni.has(k), oggi: k === chiave(oggi) };
  });
}

export function settimaneDiFila(profilo, storico, oggi) {
  const previste = profilo?.giorniSettimana ?? profilo?.giorni?.length ?? 0;
  if (previste <= 0) return 0;
  const perSettimana = new Map();
  let primo = null;
  for (const voce of storico ?? []) {
    const d = dataDi(voce);
    if (!d) continue;
    const l = lunedi(d);
    const k = chiave(l);
    perSettimana.set(k, (perSettimana.get(k) ?? 0) + 1);
    if (!primo || l < primo) primo = l;
  }
  if (!primo) return 0;
  const completa = (l) => (perSettimana.get(chiave(l)) ?? 0) >= previste;
  let l = lunedi(oggi);
  let fila = 0;
  // La settimana in corso conta solo se è già completa; se non lo è non interrompe la serie.
  if (completa(l)) fila += 1;
  l = aggiungiGiorni(l, -7);
  while (l >= primo && completa(l)) {
    fila += 1;
    l = aggiungiGiorni(l, -7);
  }
  return fila;
}

// Durata stimata in secondi: 5 minuti di riscaldamento; per ogni esercizio 1 minuto per preparare l'attrezzo,
// poi per ogni serie 4 secondi per partire più le ripetizioni al ritmo, e i recuperi tra una serie e l'altra.
export function secondiStimati(slot) {
  if (!slot?.length) return 0;
  let secondi = 300;
  for (const s of slot) {
    secondi += 60 + s.serie * (4 + s.repMax * s.secondiRip) + (s.serie - 1) * s.recupero;
  }
  return secondi;
}

export function minutiStimati(seduta) {
  const secondi = secondiStimati(seduta?.slot);
  const minuti = Math.round(secondi / 60 / 5) * 5;
  return secondi > 0 ? Math.max(5, minuti) : 0;
}
