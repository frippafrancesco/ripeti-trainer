// Registro delle scene disegnate: quali esercizi ne hanno una (puro, non importa i moduli di disegno).
export const SCENE = {
  'lat-machine': { scena: 'lat', miniatura: 0.92, fasi: ['Tira', 'Risali piano'] },
  'squat-a-corpo-libero': { scena: 'squat', miniatura: 1, fasi: ['Scendi piano', 'Sali'] },
  'distensioni-con-manubri-su-panca': { scena: 'panca', miniatura: 0.15, fasi: ['Scendi piano', 'Spingi'] },
};

const FASI_PER_PARTE = {
  discesa: ['Scendi piano', 'Risali'],
  tirata: ['Tira', 'Torna piano'],
  spinta: ['Spingi', 'Torna piano'],
};

export function idConScena() {
  return new Set(Object.keys(SCENE));
}

export function fasiDi(esercizio) {
  const s = SCENE[esercizio.id];
  if (s) return s.fasi;
  if (esercizio.ritmo && esercizio.ritmo.tenuta != null) return ['Tieni', 'Tieni'];
  return FASI_PER_PARTE[esercizio.ritmo && esercizio.ritmo.parte] || FASI_PER_PARTE.discesa;
}
