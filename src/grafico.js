// Grafico a linea in SVG, disegnato da noi con createElementNS (nessuna dipendenza).
import { dataBreve } from './formato.js';
import { h } from './h.js';

const NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

function tempo(x) {
  if (x instanceof Date) return x.getTime();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(x));
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  const t = new Date(x).getTime();
  return Number.isNaN(t) ? NaN : t;
}

function etichettaData(x) {
  const d = x instanceof Date ? x : new Date(tempo(x));
  const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return dataBreve(k);
}

const numero = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

// punti: [{x: Date|'AAAA-MM-GG', y: number}]. Con meno di 2 punti validi restituisce un messaggio al posto del grafico.
export function lineaSVG(punti, { larghezza = 360, altezza = 200, unita = '' } = {}) {
  const buoni = (punti ?? [])
    .map((p) => ({ x: p.x, t: tempo(p.x), y: Number(p.y) }))
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.y))
    .sort((a, b) => a.t - b.t);
  if (buoni.length < 2) {
    return h('p', { class: 'grafico-vuoto' }, 'Servono almeno due allenamenti con questo esercizio per vedere l\'andamento.');
  }
  const margine = { sx: 44, dx: 14, su: 14, giu: 28 };
  const l = larghezza - margine.sx - margine.dx;
  const a = altezza - margine.su - margine.giu;
  const t0 = buoni[0].t;
  const ultimoPunto = buoni[buoni.length - 1];
  const t1 = ultimoPunto.t;
  let ymin = Math.min(...buoni.map((p) => p.y));
  let ymax = Math.max(...buoni.map((p) => p.y));
  if (ymax === ymin) { ymax += 1; ymin -= 1; }
  const respiro = (ymax - ymin) * 0.12;
  ymin = Math.max(0, ymin - respiro);
  ymax += respiro;
  const X = (t) => margine.sx + (t1 === t0 ? l / 2 : ((t - t0) / (t1 - t0)) * l);
  const Y = (y) => margine.su + (1 - (y - ymin) / (ymax - ymin)) * a;

  const svg = el('svg', {
    viewBox: `0 0 ${larghezza} ${altezza}`, class: 'grafico', role: 'img',
    'aria-label': `Andamento: da ${numero(buoni[0].y)} a ${numero(ultimoPunto.y)} ${unita}`.trim(),
  });
  // Linee guida orizzontali con il valore.
  for (let i = 0; i <= 3; i++) {
    const v = ymin + ((ymax - ymin) * i) / 3;
    const y = Y(v);
    svg.appendChild(el('line', { x1: margine.sx, x2: larghezza - margine.dx, y1: y, y2: y, class: 'grafico-guida' }));
    const t = el('text', { x: margine.sx - 6, y: y + 4, class: 'grafico-testo', 'text-anchor': 'end' });
    t.textContent = numero(v);
    svg.appendChild(t);
  }
  // Area sotto la linea e linea.
  const coord = buoni.map((p) => `${X(p.t).toFixed(1)},${Y(p.y).toFixed(1)}`);
  svg.appendChild(el('polygon', {
    class: 'grafico-area',
    points: `${X(buoni[0].t).toFixed(1)},${Y(ymin).toFixed(1)} ${coord.join(' ')} ${X(ultimoPunto.t).toFixed(1)},${Y(ymin).toFixed(1)}`,
  }));
  svg.appendChild(el('polyline', { class: 'grafico-linea', points: coord.join(' ') }));
  buoni.forEach((p, i) => {
    const ultimo = i === buoni.length - 1;
    const c = el('circle', { cx: X(p.t).toFixed(1), cy: Y(p.y).toFixed(1), r: ultimo ? 5 : 3.5, class: ultimo ? 'grafico-punto grafico-punto-ultimo' : 'grafico-punto' });
    const titolo = el('title');
    titolo.textContent = `${etichettaData(p.x)}: ${numero(p.y)} ${unita}`.trim();
    c.appendChild(titolo);
    svg.appendChild(c);
  });
  // Date agli estremi.
  const d0 = el('text', { x: margine.sx, y: altezza - 8, class: 'grafico-testo', 'text-anchor': 'start' });
  d0.textContent = etichettaData(buoni[0].x);
  const d1 = el('text', { x: larghezza - margine.dx, y: altezza - 8, class: 'grafico-testo', 'text-anchor': 'end' });
  d1.textContent = etichettaData(ultimoPunto.x);
  svg.appendChild(d0);
  svg.appendChild(d1);
  return svg;
}
