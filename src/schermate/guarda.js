// Guarda: la scheda di un esercizio, con il disegno che si muove al ritmo di oggi.
// Il movimento non dipende da «riduci movimento»: è il contenuto della schermata, e si ferma col pulsante.
import { h, riempi } from '../h.js';
import { icona } from '../ui.js';
import { trovaEsercizio } from '../catalogo.js';
import { SCENE, fasiDi } from '../scene/registro.js';
import { posaAlTempo } from '../ritmo.js';
import { creaDisegno, nuovoSvg, partiDi, sforzo } from '../disegno.js';
import { anima, ferma } from '../animazione.js';
import { ritmoDiOggi } from '../vista.js';

function elencoMuscoli(titolo, lista) {
  if (!lista || !lista.length) return null;
  return h('div', { class: 'guarda-blocco' },
    h('h2', { class: 'sottotitolo' }, titolo),
    h('ul', { class: 'muscoli' }, lista.map((m) => h('li', null, m))));
}

export function mostra(radice, app, id) {
  const es = id ? trovaEsercizio(id, app.catalogo) : null;
  if (!es) {
    // Id che non c'è: si torna a Oggi senza lasciare questo indirizzo nella cronologia.
    history.replaceState(null, '', '#/oggi');
    app.vai('#/oggi');
    return;
  }

  const adesso = new Date();
  const { ritmo, testo: testoDelRitmo } = ritmoDiOggi(es, app.stato.storico, adesso);
  const haScena = Object.prototype.hasOwnProperty.call(SCENE, es.id);
  const fasi = fasiDi(es);
  const parti = partiDi(es.id);
  // Arrivati dall'interno dell'app si torna indietro nella cronologia; con un indirizzo diretto si va a Oggi.
  const dallApp = !!app.guardaDa;
  app.guardaDa = null;

  const fase = h('span', { class: 'det-fase', 'aria-hidden': 'true' });
  const play = haScena
    ? h('button', { class: 'btn-play', type: 'button' }, 'Ferma')
    : null;
  const svg = haScena ? nuovoSvg('figura-svg') : null;

  const palco = haScena
    ? h('div', { class: 'det-palco' }, svg)
    : h('div', { class: 'det-palco det-senza-disegno' },
      h('p', { class: 'lead' }, 'Il disegno di questo esercizio arriverà presto'));

  riempi(radice, h('div', { class: 'guarda' },
    h('button', {
      class: 'btn-indietro', type: 'button', 'aria-label': 'Indietro',
      onclick: () => { if (dallApp) history.back(); else app.vai('#/oggi'); },
    }, icona('indietro', 22), 'Indietro'),
    h('div', { class: 'det-griglia' },
      h('figure', { class: 'det-figura' },
        palco,
        h('figcaption', { class: 'det-didascalia' },
          h('span', { class: 'det-fase-blocco' }, fase, h('span', { class: 'det-ritmo' }, testoDelRitmo)),
          play)),
      h('div', { class: 'det-testo' },
        h('h1', { class: 'titolo-medio', tabindex: '-1' }, es.nome),
        es.perche ? h('div', { class: 'guarda-blocco' },
          h('h2', { class: 'sottotitolo' }, 'Perché lo fai'),
          h('p', null, es.perche)) : null,
        parti.length ? h('div', { class: 'guarda-blocco' },
          h('h2', { class: 'sottotitolo' }, 'Le parti dell\'attrezzo'),
          h('ol', { class: 'parti' }, parti.map((p) => h('li', null, h('span', null, h('b', null, p.nome), ' ', p.cosa))))) : null,
        elencoMuscoli('Muscoli principali', es.muscoli?.principali),
        elencoMuscoli('Muscoli di aiuto', es.muscoli?.secondari),
        h('div', { class: 'guarda-blocco' },
          h('h2', { class: 'sottotitolo' }, 'Come si fa'),
          h('ul', { class: 'indicazioni' }, (es.esecuzione || []).map((r) => h('li', null, r)))),
        es.errore ? h('div', { class: 'guarda-blocco' },
          h('h2', { class: 'sottotitolo' }, 'Errore da evitare'),
          h('p', null, es.errore)) : null))));

  if (!haScena) return;

  // Scena intera con i bollini numerati; la figura si muove al ritmo di oggi.
  const fig = creaDisegno(svg, es.id, { modo: 'prepara' });
  const fermo = SCENE[es.id].miniatura;
  let t = 0;
  let parola = null;
  const imposta = (testo) => { if (testo !== parola) { parola = testo; fase.textContent = testo; } };
  const passo = (dt) => {
    // Schermata lasciata: l'animatore si toglie da solo (il ciclo non ha un «ferma tutto»).
    if (!svg.isConnected) { ferma(passo); return; }
    t += dt;
    const posa = posaAlTempo(ritmo, t);
    fig.aggiorna(posa.d, sforzo(es.id, ritmo, posa));
    imposta(fasi[posa.fase]);
  };
  const mostraFermo = () => { fig.aggiorna(fermo, 0.9); imposta(''); };

  let gira = true;
  play.addEventListener('click', () => {
    gira = !gira;
    play.textContent = gira ? 'Ferma' : 'Mostra il movimento';
    if (gira) { t = 0; anima(passo); } else { ferma(passo); mostraFermo(); }
  });
  anima(passo);
}
