// Registro delle scene disegnate: quali esercizi ne hanno una (puro, non importa i moduli di disegno SVG).
// Tre scene sono fatte a mano (lat, squat, panca); le altre sono descrizioni di dati (descrizioni/*.js)
// che il motore di scena-descritta.js trasforma in disegno. Una descrizione che non passa i controlli
// non entra: l'esercizio resta senza scena (e fuori dalle schede) invece di rompere l'app.
import { DESCRIZIONI } from './descrizioni/indice.js';
import { valida } from './scena-descritta.js';

export const SCENE = {
  'lat-machine': { scena: 'lat', miniatura: 0.92, fasi: ['Tira', 'Risali piano'] },
  'squat-a-corpo-libero': { scena: 'squat', miniatura: 1, fasi: ['Scendi piano', 'Sali'] },
  'distensioni-con-manubri-su-panca': { scena: 'panca', miniatura: 0.15, fasi: ['Scendi piano', 'Spingi'] },
};

// Le voci del registro per un elenco di descrizioni: { voci: { id: voce }, descritte: { id: descrizione }, errori: [testo] }.
// Le descrizioni che non vanno, o con un id che ha già una scena, restano fuori e finiscono negli errori.
export function registraDescrizioni(descrizioni, gia = {}) {
  const voci = {}, descritte = {}, errori = [];
  for (const d of descrizioni) {
    try {
      valida(d);
      if (Object.prototype.hasOwnProperty.call(gia, d.id) || Object.prototype.hasOwnProperty.call(voci, d.id)) {
        throw new Error(`Descrizione «${d.id}»: l'esercizio ha già una scena`);
      }
      voci[d.id] = { scena: 'descritta', miniatura: d.miniatura, fasi: d.fasi.slice() };
      descritte[d.id] = d;
    } catch (e) {
      errori.push(e.message);
    }
  }
  return { voci, descritte, errori };
}

const REGISTRATE = registraDescrizioni(DESCRIZIONI, SCENE);
Object.assign(SCENE, REGISTRATE.voci);
const DESCRITTE = REGISTRATE.descritte;
for (const e of REGISTRATE.errori) console.error(e);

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

// La descrizione di un esercizio con scena descritta (null per le scene a mano e per chi non ha scena).
export function descrizioneDi(id) {
  return Object.prototype.hasOwnProperty.call(DESCRITTE, id) ? DESCRITTE[id] : null;
}

// Frasi di «Prepara l'attrezzo» delle scene descritte, con la chiave di frasi.js: { 'prep_<id>': testo }.
export function frasiPreparazione() {
  const fuori = {};
  for (const [id, d] of Object.entries(DESCRITTE)) fuori[`prep_${id}`] = d.voce;
  return fuori;
}

// Il catalogo con il «perché lo fai» delle scene descritte dove il catalogo non lo ha già.
// Restituisce un catalogo nuovo; le voci senza cambi restano le stesse.
export function conTestiDelleScene(catalogo) {
  return catalogo.map((e) => {
    const d = e && descrizioneDi(e.id);
    return d && !e.perche ? { ...e, perche: d.perche } : e;
  });
}
