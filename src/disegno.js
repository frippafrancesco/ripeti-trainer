// Colla tra il registro delle scene (puro) e i moduli di disegno copiati dalla prova.
// Le schermate parlano per id del catalogo; qui si passa al nome della scena (lat, squat, panca).
import { creaScenaA, PARTI, intensitaLat } from './scene/scena-a.js';
import { SCENE } from './scene/registro.js';
import { faseSforzo } from './ritmo.js';

const NS = 'http://www.w3.org/2000/svg';

export function nuovoSvg(classe) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', classe);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  return svg;
}

// Altezza / larghezza di un svg già in pagina (se non è ancora disposto, un valore di riserva).
export function rapportoDi(svg, riserva = 1.2) {
  const b = svg.getBoundingClientRect();
  return b.width > 10 && b.height > 10 ? b.height / b.width : riserva;
}

const scenaDi = (esercizioId) => (Object.prototype.hasOwnProperty.call(SCENE, esercizioId) ? SCENE[esercizioId].scena : null);

// Scena A dell'esercizio: 'prepara' = scena intera con i bollini numerati, 'serie' = inquadratura sul gesto.
// rapporto = altezza / larghezza del riquadro (se manca, si misura l'svg). Risponde ad aggiorna(d, sforzo, { muscoli }).
// Esercizio senza scena: l'svg resta vuoto e aggiorna non fa nulla (le schermate mostrano un testo al suo posto).
export function creaDisegno(svg, esercizioId, { modo = 'serie', rapporto } = {}) {
  const scena = scenaDi(esercizioId);
  if (!scena) {
    while (svg.firstChild) svg.firstChild.remove();
    return { aggiorna() {} };
  }
  const r = rapporto ?? rapportoDi(svg, 5 / 6);
  return creaScenaA(svg, scena, { modo, parti: modo === 'prepara' ? PARTI[scena] : null, rapporto: r });
}

// Le parti numerate di «Prepara l'attrezzo» (stessi numeri dei bollini sul disegno).
export function partiDi(esercizioId) {
  const scena = scenaDi(esercizioId);
  return scena ? PARTI[scena].map(({ nome, cosa }) => ({ nome, cosa })) : [];
}

// Quanto si accendono i muscoli (0..1) nella posa data da posaAlTempo.
// Lat machine: pieni mentre tiri, più tenui mentre risali. Gli altri: più forti nella fase di sforzo.
export function sforzo(esercizioId, ritmo, posa) {
  if (scenaDi(esercizioId) === 'lat') return intensitaLat(posa);
  return posa.fase === faseSforzo(ritmo) ? 0.62 + 0.38 * Math.sin(Math.PI * posa.s) : 0.62;
}
