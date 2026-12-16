// Ritmi di esecuzione e posa al tempo (puro, senza DOM).
const ease = (s) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, s)));
const eTenuta = (r) => r && r.tenuta != null;

export function ritmoPer(esercizio, tipo) {
  const r = esercizio.ritmo;
  if (tipo === 'controllo' && !eTenuta(r) && r.parte === 'discesa') return { ...r, pa: 0 };
  return { ...r };
}

const GIORNO = 86400000;
export function tipoRitmo(storico, esercizioId, oggi) {
  if (!storico || !storico.length) return 'impara';
  const prima = Math.min(...storico.map((s) => new Date(s.inizio).getTime()));
  if (Math.round((oggi.getTime() - prima) / GIORNO) < 14) return 'impara';
  const sedute = storico.filter((s) => (s.esercizi || []).some((e) => e.esercizioId === esercizioId && (e.serie || []).length > 0)).length;
  return sedute < 3 ? 'impara' : 'controllo';
}

export function ciclo(ritmo) {
  if (eTenuta(ritmo)) return ritmo.tenuta;
  return ritmo.a + (ritmo.pa || 0) + ritmo.b + (ritmo.pb || 0);
}

// Posizione nel movimento al tempo t (secondi dall'inizio della ripetizione).
export function posaAlTempo(ritmo, t) {
  if (eTenuta(ritmo)) return { d: 1, fase: 0, s: 1, ferma: true };
  const c = ciclo(ritmo);
  const x = ((t % c) + c) % c;
  const { a, b } = ritmo;
  const pa = ritmo.pa || 0;
  if (x < a) { const s = x / a; return { d: ease(s), fase: 0, s }; }
  if (x < a + pa) return { d: 1, fase: 0, s: 1, ferma: true };
  if (x < a + pa + b) { const s = (x - a - pa) / b; return { d: 1 - ease(s), fase: 1, s }; }
  return { d: 0, fase: 1, s: 1, ferma: true };
}

// Anteprima in «Prepara l'attrezzo»: lo stesso gesto, più lento, con un respiro a fine ripetizione.
export function posaAnteprima(ritmo, t) {
  if (eTenuta(ritmo)) return { d: 1, fase: 0, s: 1, ferma: true };
  const { a, pa = 0, b } = ritmo;
  return posaAlTempo({ a: a * 1.3, pa, b: b * 1.3, pb: 1.2 }, t);
}

export function faseSforzo(ritmo) {
  return ritmo.parte === 'discesa' ? 1 : 0;
}

export function durataSerie(ritmo, reps, perLato) {
  const lati = perLato ? 2 : 1;
  if (eTenuta(ritmo)) return ritmo.tenuta * lati;
  return reps * ciclo(ritmo) * lati;
}

const sec = (n) => (n === 1 ? 'secondo' : 'secondi');
const minuscola = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export function testoRitmo(ritmo, fasi) {
  if (eTenuta(ritmo)) return `${fasi[0]} la posizione per ${ritmo.tenuta} ${sec(ritmo.tenuta)}.`;
  let t = `${fasi[0]} in ${ritmo.a} ${sec(ritmo.a)}`;
  if (ritmo.pa) t += `, fermati ${ritmo.pa}`;
  t += `, ${minuscola(fasi[1])} in ${ritmo.b}`;
  if (ritmo.pb) t += `, fermati ${ritmo.pb}`;
  return t + '.';
}
