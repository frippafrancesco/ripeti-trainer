// Oggi: un solo pulsante grande «Oggi fai questo», la seduta con le miniature, gli avvisi della scheda.
// Con la seduta iniziata il pulsante diventa «Riprendi l'allenamento». Senza sicurezza a posto
// o senza esercizi adatti non c'è nessun pulsante per allenarsi.
import { h, riempi } from '../h.js';
import { icona, conferma, riquadroBlocco } from '../ui.js';
import { fattoOggi } from '../calendario.js';
import { creaSeduta, serieFatte } from '../seduta.js';
import { sicurezzaOk } from '../profilo.js';
import { SCENE } from '../scene/registro.js';
import { creaDisegno, nuovoSvg } from '../disegno.js';
import { anima, ferma } from '../animazione.js';
import { righeSeduta, statoOggi, minutiDellaSeduta, bloccoSicurezza } from '../vista.js';

const RAPPORTO_MINIATURA = 5 / 6; // altezza / larghezza del riquadro (6 / 5 nel CSS)

function riquadroAvvisi(avvisi) {
  if (!avvisi.length) return null;
  return h('div', { class: 'banner banner-attenzione', role: 'note' }, icona('info', 20),
    h('div', { class: 'banner-testo' }, avvisi.map((a) => h('p', null, a))));
}

// Sicurezza non a posto: il riquadro dice perché (risposte mancanti, età, medico).
function schermataBloccata(blocco) {
  return h('div', { class: 'pagina' },
    h('h1', { class: 'titolo-medio' }, 'Oggi'),
    riquadroBlocco(blocco));
}

function schermataVuota(avvisi) {
  return h('div', { class: 'pagina' },
    h('h1', { class: 'titolo-medio' }, 'Oggi'),
    h('p', { class: 'lead' }, 'Per ora non c\'è un allenamento pronto per le tue risposte.'),
    riquadroAvvisi(avvisi),
    h('a', { class: 'btn btn-primario btn-grande btn-blocco', href: '#/accoglienza' }, 'Rivedi le risposte'));
}

// Ogni miniatura sta ferma nella posa di riposo; all'apertura fanno una ripetizione ciascuna, una dopo l'altra.
function movimentoIniziale(miniature) {
  if (!miniature.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let t = 0;
  const intro = (dt) => {
    if (!miniature[0].svg.isConnected) { ferma(intro); return; } // schermata lasciata
    t += dt;
    let finito = true;
    for (const m of miniature) {
      const s = (t - m.ritardo) / 2.2;
      if (s < 1) finito = false;
      if (s <= 0) continue;
      const altro = m.base > 0.5 ? 0 : 1;
      const k = Math.sin(Math.PI * Math.min(1, s)) ** 2;
      m.fig.aggiorna(m.base + (altro - m.base) * k, 0.85);
    }
    if (finito) ferma(intro);
  };
  anima(intro);
}

function elenco(app, righe) {
  const miniature = [];
  const voci = righe.map((r, i) => {
    const svg = nuovoSvg('figura-svg miniatura-svg');
    const scena = Object.prototype.hasOwnProperty.call(SCENE, r.id) ? SCENE[r.id] : null;
    const fig = creaDisegno(svg, r.id, { modo: 'serie', rapporto: RAPPORTO_MINIATURA });
    if (scena) {
      fig.aggiorna(scena.miniatura, 0.85);
      miniature.push({ fig, svg, base: scena.miniatura, ritardo: 0.25 + miniature.length * 0.3 });
    }
    return h('li', null,
      h('a', {
        class: 'voce-es', href: `#/guarda/${encodeURIComponent(r.id)}`,
        onclick: () => { app.guardaDa = '#/oggi'; },
      },
      h('span', { class: 'voce-es-num', 'aria-hidden': 'true' }, String(i + 1)),
      h('span', { class: 'voce-es-palco' }, svg),
      h('span', { class: 'voce-es-testo' },
        h('span', { class: 'voce-es-nome' }, r.nome),
        h('span', { class: 'voce-es-meta' }, r.serie),
        r.carico ? h('span', { class: 'voce-es-meta voce-es-carico' }, r.carico) : null),
      h('span', { class: 'voce-es-vai', 'aria-hidden': 'true' }, icona('indietro', 20))));
  });
  return { lista: h('ul', { class: 'lista-esercizi', 'aria-label': 'Esercizi di oggi' }, voci), miniature };
}

export function mostra(radice, app) {
  const { stato } = app;
  const adesso = new Date();
  const sicuro = sicurezzaOk(stato.sicurezza);
  if (!sicuro) { riempi(radice, schermataBloccata(bloccoSicurezza(stato.sicurezza))); return; }

  const inCorso = stato.inCorso;
  const pronta = inCorso ? null : creaSeduta(stato, { catalogo: app.catalogo, conScena: app.conScena, adesso });
  const s = statoOggi({ sicurezzaOk: sicuro, inCorso, seduta: pronta, fattoOggi: fattoOggi(stato.storico, adesso) });
  const avvisi = stato.piano?.avvisi ?? [];
  if (s.vista === 'vuota') { riempi(radice, schermataVuota(avvisi)); return; }

  const c = inCorso ?? pronta;
  const righe = righeSeduta(c, app.catalogo);
  const minuti = minutiDellaSeduta(stato.piano, c);
  const meta = [minuti > 0 ? `Circa ${minuti} minuti` : null, `${righe.length} ${righe.length === 1 ? 'esercizio' : 'esercizi'}`]
    .filter(Boolean).join(' · ');
  const { lista, miniature } = elenco(app, righe);

  const ricomincia = async () => {
    const si = await conferma({
      titolo: 'Ricominciare da capo?',
      testo: 'L\'allenamento iniziato si cancella e la prossima volta riparti dal primo esercizio.',
      ok: 'Ricomincia da capo', annulla: 'Annulla', pericolo: true,
    });
    if (!si) return;
    stato.inCorso = null;
    app.salva();
    app.vai('#/oggi');
  };

  riempi(radice, h('div', { class: 'pagina' },
    h('h1', { class: 'titolo-medio' }, c.nomeSeduta),
    h('p', { class: 'meta oggi-meta' }, meta),
    s.avvisoFatto ? h('p', { class: 'meta oggi-fatto' }, 'Oggi ti sei già allenato: se vuoi, puoi farne un\'altra.') : null,
    s.riprendi ? h('p', { class: 'meta oggi-fatto' }, (serieFatte(c) > 0 ? `Hai già fatto ${serieFatte(c)} serie.` : 'Hai un allenamento già iniziato.')) : null,
    h('a', { class: 'btn btn-giallo btn-grande btn-blocco', href: '#/allenamento' },
      s.riprendi ? 'Riprendi l\'allenamento' : 'Oggi fai questo'),
    s.ricomincia ? h('button', { class: 'btn btn-contorno btn-blocco', type: 'button', onclick: ricomincia }, 'Ricomincia da capo') : null,
    riquadroAvvisi(avvisi),
    lista));
  movimentoIniziale(miniature);
}
