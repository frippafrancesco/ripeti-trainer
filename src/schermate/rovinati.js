// Schermata mostrata quando i dati salvati non si leggono. L'originale resta sotto «ripeti-trainer.v1.rovinato».
import { h } from '../h.js';
import { statoVuoto } from '../store.js';
import { importaCopia } from './impostazioni.js';

export function mostra(radice, app) {
  radice.appendChild(h('div', { class: 'pagina' },
    h('h1', { class: 'titolo' }, 'I dati salvati non si leggono'),
    h('p', { class: 'sottotitolo' }, 'Può succedere dopo un aggiornamento o se il telefono ha chiuso l\'app a metà di un salvataggio. Non ho cancellato niente: l\'originale è conservato su questo telefono.'),
    h('div', { class: 'colonna' },
      h('button', { class: 'btn btn-primario btn-blocco', type: 'button', onclick: () => importaCopia(app) }, 'Importa una copia'),
      h('button', {
        class: 'btn btn-secondario btn-blocco', type: 'button',
        onclick: () => { app.sostituisciStato(statoVuoto()); app.vai('#/accoglienza'); },
      }, 'Ricomincia da zero'))));
}
