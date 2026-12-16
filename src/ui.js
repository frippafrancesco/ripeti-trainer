// Pezzi di interfaccia condivisi: icone SVG nostre, finestre a foglio, conferme.
import { h, riempi } from './h.js';

const NS = 'http://www.w3.org/2000/svg';

// Tracciati semplici, 24x24, linea 2 px. Sono costanti nostre, mai dati.
const ICONE = {
  oggi: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 15l2 2 4-4',
  scheda: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  progressi: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  impostazioni: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  check: 'M5 12.5l4.5 4.5L19 7',
  indietro: 'M15 5l-7 7 7 7',
  chiudi: 'M6 6l12 12M18 6L6 18',
  piu: 'M12 5v14M5 12h14',
  meno: 'M5 12h14',
  scambia: 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  esterno: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  traguardo: 'M5 21V4M5 4h12l-2.5 4L17 12H5',
  scarico: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  info: 'M12 11v5M12 7.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
};

export function icona(nome, dimensione = 22) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(dimensione));
  svg.setAttribute('height', String(dimensione));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', ICONE[nome] ?? '');
  svg.appendChild(p);
  return svg;
}

const FOCALIZZABILI = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

// Apre una finestra a foglio dal basso. `corpo` e `azioni` sono nodi o liste di nodi.
// Restituisce {chiudi}. `alChiudere` viene chiamata una sola volta alla chiusura.
// `attesaTocco` (ms): per quel tempo un tocco sullo sfondo non chiude (il secondo tocco di un doppio tocco).
export function apriFinestra({ titolo, corpo = [], azioni = [], alChiudere = null, attesaTocco = 0 }) {
  const precedente = document.activeElement;
  const apertaAlle = Date.now();
  const idTitolo = 'finestra-titolo-' + Math.random().toString(36).slice(2, 8);
  let chiusa = false;
  const sfondo = h('div', { class: 'finestra-sfondo' });
  const finestra = h('div', { class: 'finestra', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitolo },
    h('h2', { class: 'finestra-titolo', id: idTitolo }, titolo),
    h('div', { class: 'finestra-corpo' }, corpo),
    azioni.length ? h('div', { class: 'finestra-azioni' }, azioni) : null);

  const chiudi = () => {
    if (chiusa) return;
    chiusa = true;
    document.removeEventListener('keydown', tasti, true);
    sfondo.remove();
    finestra.remove();
    document.body.classList.remove('finestra-aperta');
    if (precedente && typeof precedente.focus === 'function' && document.contains(precedente)) precedente.focus();
    if (alChiudere) alChiudere();
  };
  function tasti(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(); return; }
    if (e.key !== 'Tab') return;
    const lista = [...finestra.querySelectorAll(FOCALIZZABILI)];
    if (!lista.length) return;
    const primo = lista[0], ultimo = lista[lista.length - 1];
    if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
  }
  sfondo.addEventListener('click', () => { if (Date.now() - apertaAlle >= attesaTocco) chiudi(); });
  document.addEventListener('keydown', tasti, true);
  document.body.classList.add('finestra-aperta');
  document.body.append(sfondo, finestra);
  const primo = finestra.querySelector(FOCALIZZABILI);
  (primo ?? finestra).focus?.();
  return { chiudi, finestra };
}

// Domanda sì/no. Risolve true se si conferma.
export function conferma({ titolo, testo, ok = 'Conferma', annulla = 'Annulla', pericolo = false }) {
  return new Promise((risolvi) => {
    let esito = false;
    const f = apriFinestra({
      titolo,
      corpo: h('p', { class: 'sottotitolo' }, testo),
      azioni: [
        h('button', { class: 'btn btn-secondario btn-blocco', type: 'button', onclick: () => f.chiudi() }, annulla),
        h('button', {
          class: 'btn btn-blocco ' + (pericolo ? 'btn-pericolo' : 'btn-primario'),
          type: 'button',
          onclick: () => { esito = true; f.chiudi(); },
        }, ok),
      ],
      alChiudere: () => risolvi(esito),
    });
  });
}

// Messaggio breve in basso (un solo messaggio alla volta).
let timerAvviso = null;
export function mostraAvviso(testo) {
  let contenitore = document.getElementById('avvisi');
  if (!contenitore) { contenitore = h('div', { id: 'avvisi', 'aria-live': 'polite' }); document.body.appendChild(contenitore); }
  riempi(contenitore, h('div', { class: 'avviso', role: 'status' }, testo));
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(() => riempi(contenitore), 3500);
}

// Riquadro di Oggi e della Scheda con la sicurezza non a posto: `blocco` viene da bloccoSicurezza (vista.js).
export function riquadroBlocco(blocco) {
  return [
    h('div', { class: 'banner banner-attenzione', role: 'alert' }, icona('info', 20),
      h('div', { class: 'banner-testo' },
        h('p', null, h('strong', null, blocco.titolo)),
        blocco.testo ? h('p', null, blocco.testo) : null)),
    blocco.azioni.map((a, i) => h('a', { class: `btn ${i === 0 ? 'btn-secondario' : 'btn-testo'} btn-blocco`, href: a.href }, a.testo)),
  ];
}
