// Scheda: le sedute della settimana (A, B…) con gli esercizi, le serie e il «perché lo fai».
import { h, riempi } from '../h.js';
import { icona, riquadroBlocco } from '../ui.js';
import { minutiStimati } from '../calendario.js';
import { testoSerieScheda, eserciziDellaSeduta, bloccoSicurezza } from '../vista.js';

function riga(app, { slot, es }) {
  return h('li', null,
    h('a', {
      class: 'sc-voce', href: `#/guarda/${encodeURIComponent(es.id)}`,
      onclick: () => { app.guardaDa = '#/scheda'; },
    },
    h('span', { class: 'sc-nome' }, es.nome),
    h('span', { class: 'sc-serie' }, testoSerieScheda(slot, es)),
    es.perche ? h('span', { class: 'sc-perche' }, es.perche) : null));
}

function seduta(app, piano, s) {
  const voci = eserciziDellaSeduta(s, piano, app.stato.profilo, app.catalogo, app.conScena);
  const minuti = minutiStimati({ slot: voci.map((v) => v.slot) });
  return h('section', { class: 'sc-seduta', 'aria-label': `Seduta ${s.id}` },
    h('div', { class: 'sc-seduta-testa' },
      h('h2', { class: 'sc-seduta-nome' }, `${s.id} · ${s.nome}`),
      minuti > 0 ? h('span', { class: 'meta' }, `circa ${minuti} minuti`) : null),
    voci.length
      ? h('ul', { class: 'sc-lista' }, voci.map((v) => riga(app, v)))
      : h('p', { class: 'meta' }, 'Questa seduta non ha esercizi.'));
}

export function mostra(radice, app) {
  // Con la sicurezza non a posto non c'è una scheda: lo stesso riquadro di Oggi, non un elenco vuoto.
  const blocco = bloccoSicurezza(app.stato.sicurezza);
  if (blocco) {
    riempi(radice, h('div', { class: 'pagina' }, h('h1', { class: 'titolo-medio' }, 'La tua scheda'), riquadroBlocco(blocco)));
    return;
  }
  const piano = app.stato.piano;
  const sedute = Array.isArray(piano?.sedute) ? piano.sedute : [];
  const avvisi = piano?.avvisi ?? [];
  riempi(radice, h('div', { class: 'pagina' },
    h('h1', { class: 'titolo-medio' }, 'La tua scheda'),
    avvisi.length ? h('div', { class: 'banner banner-attenzione', role: 'note' }, icona('info', 20),
      h('div', { class: 'banner-testo' }, avvisi.map((a) => h('p', null, a)))) : null,
    sedute.map((s) => seduta(app, piano, s)),
    h('a', { class: 'btn btn-secondario btn-blocco', href: '#/accoglienza' }, 'Rifai le domande')));
}
