// Formattazione per l'interfaccia: virgola decimale, durate, date in ora locale.
const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

export function kg(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0';
  const arrotondato = Math.round(n * 100) / 100;
  return String(arrotondato).replace('.', ',');
}

export function durata(secondi) {
  const s = Math.max(0, Math.floor(Number(secondi) || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function chiaveGiorno(date) {
  const a = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const g = String(date.getDate()).padStart(2, '0');
  return `${a}-${m}-${g}`;
}

export function dataBreve(chiave) {
  const [a, m, g] = chiave.split('-').map(Number);
  const d = new Date(a, m - 1, g);
  return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}`;
}
