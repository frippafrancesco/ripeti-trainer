// Allenamento guidato e riepilogo: porta di ../prova-trainer (sezioni «allenamento» e «fine») sul tema A.
// Fasi di stato.inCorso (src/seduta.js): prepara → conto → serie → giudizio → recupero → … → fine.
// Né la preparazione né il recupero partono da soli: si va avanti solo al tocco. Ogni passaggio di fase salva.
// Il tempo viene sempre da orari assoluti (Date.now(), recupero.fineAlle): regge schermo spento e pagina in secondo piano.
// Dopo un ricaricamento la seduta riparte dall'attesa giusta (riprendi) e serve un primo tocco per voce e schermo.
// Le decisioni senza DOM (ripetizioni contate, voce, testi, chiusura) stanno in src/guida.js.
import { h, riempi } from '../h.js';
import { trovaEsercizio } from '../catalogo.js';
import { SCENE, fasiDi } from '../scene/registro.js';
import { posaAlTempo, posaAnteprima, durataSerie } from '../ritmo.js';
import { creaDisegno, nuovoSvg, partiDi, sforzo, rapportoDi } from '../disegno.js';
import { anima, ferma } from '../animazione.js';
import { parla, silenzio, sblocca, impostaVoce, schermoAcceso } from '../voce.js';
import { apriFinestra } from '../ui.js';
import { FRASI } from '../frasi.js';
import {
  CONTO, CODA, creaSeduta, corrente, iniziaSerie, partiSerie, fineSerie, giudica, saltaEsercizio, riprendi, chiudiSeduta, serieFatte,
  puoDireIlPeso, usaPesoNoto,
} from '../seduta.js';
import { descriviCarico, leggiPesoNoto, perManubrio } from '../progressione.js';
import {
  ritmoDellaSerie, statoSerie, eventiSerie, eventiConto, vistaConto, vistaRecupero, frasiPrepara, fraseRecupero, righePrepara,
  testoSerie, testoProssima, fermaSerie, esitoTermina, applicaChiusura, riepilogo, riepilogoAncoraValido,
  ATTESA_TOCCO, toccoValido, registraInAttesa,
} from '../guida.js';

const NS = 'http://www.w3.org/2000/svg';
const AVVISO_DOLORE = 'Se senti dolore, fermati.';
const DOPPIO_TOCCO = 3500;

// Chi lascia la schermata (indietro, link, nuova apertura) chiude animazione, timer, voce e schermo acceso.
let smontaPrecedente = null;

const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const testo = (el, t) => { const s = String(t); if (el.textContent !== s) el.textContent = s; };

// Altoparlante della voce guida (tracciati costanti, come nella prova).
function iconaVoce() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const [classe, d] of [['pieno', 'M4 9.5h3.5L12 5.5v13l-4.5-4H4z'], ['onde', 'M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11'], ['barra-off', 'M16 9l5 6M21 9l-5 6']]) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', classe);
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

// Il riepilogo resta nella voce di cronologia dell'allenamento (history.state): una ricarica o un
// «avanti» lo ridisegnano senza voce e senza aprire una seduta nuova; «indietro» porta alla schermata di prima.
function disegnaRiepilogo(radice, app, v, toccoDa = 0) {
  document.body.dataset.fase = 'fine';
  const titolo = h('h1', { class: 'fine-titolo', id: 'fine-titolo', tabindex: '-1' }, v.titolo);
  const aOggi = () => {
    if (!toccoValido(Date.now(), toccoDa)) return;
    silenzio();
    app.vai('#/oggi');
  };
  riempi(radice, h('section', { class: 'fine', 'aria-labelledby': 'fine-titolo' },
    h('div', { class: 'fine-corpo' },
      titolo,
      h('p', { class: 'fine-frase' }, v.frase),
      h('dl', { class: 'fine-dati' },
        h('div', null, h('dt', null, 'Tempo'), h('dd', null, v.tempo)),
        h('div', null, h('dt', null, 'Serie fatte'), h('dd', null, v.serie))),
      v.prossime.length ? h('div', { class: 'fine-prossime' },
        h('h2', { class: 'sottotitolo' }, 'La prossima volta'),
        h('ul', { class: 'prep-righe' }, v.prossime.map((p) => h('li', null, p)))) : null,
      h('button', { class: 'btn btn-chiaro btn-grande', type: 'button', onclick: aOggi }, 'Torna a Oggi'))));
  return titolo;
}

export function mostra(radice, app) {
  if (smontaPrecedente) smontaPrecedente();
  const { stato } = app;
  const catalogo = app.catalogo;

  const salvato = history.state?.riepilogo;
  if (!stato.inCorso && salvato) {
    // Solo se quella seduta è ancora nello storico; altrimenti si ignora e si va a Oggi.
    if (riepilogoAncoraValido(salvato, stato.storico)) {
      const titolo = disegnaRiepilogo(radice, app, salvato);
      // Dopo la schermata il router porta il fuoco sul contenitore: il titolo lo riprende subito dopo.
      setTimeout(() => { if (titolo.isConnected) titolo.focus({ preventScroll: true }); }, 0);
      return;
    }
    history.replaceState(null, '', '#/oggi');
    app.vai('#/oggi');
    return;
  }

  // ---------- Apertura ----------
  let c = stato.inCorso;
  const nuova = !c;
  if (nuova) {
    c = creaSeduta(stato, { catalogo, conScena: app.conScena, adesso: new Date() });
    if (!c) {
      app.avviso('Per ora non c\'è un allenamento pronto per le tue risposte.');
      history.replaceState(null, '', '#/oggi');
      app.vai('#/oggi');
      return;
    }
  } else {
    const prima = c.fase;
    riprendi(c, Date.now());
    if (c.fase !== prima) app.salva();
  }

  const S = {
    vivo: true, avviato: false,
    t0: 0, pausa: false, pausaDa: 0, prima: -1, ta: 0,
    fig: null, figChiave: '', rapporto: 0, ultima: null,
    recFinito: false, terminaAlle: 0, timerTermina: 0, giroVoce: 0, toccoDa: 0,
    finestraPeso: null,
  };

  const es = () => trovaEsercizio(corrente(c).esercizioId, catalogo);
  const nomeDi = (x) => trovaEsercizio(x.esercizioId, catalogo)?.nome ?? x.esercizioId;

  // Frasi in fila, finché `ancora()` è vero; una nuova fila interrompe la precedente.
  const inFila = (chiavi, ancora) => chiavi.reduce((p, k) => p.then(() => (ancora() ? parla(k) : null)), Promise.resolve());
  function dici(...chiavi) {
    const mio = ++S.giroVoce;
    inFila(chiavi, () => S.giroVoce === mio && S.vivo);
  }
  function diciUltima(chiavi) { if (chiavi.length) dici(chiavi[chiavi.length - 1]); }

  function smonta({ tieniVoce = false } = {}) {
    if (!S.vivo) return;
    S.vivo = false;
    ferma(passo);
    clearTimeout(S.timerTermina);
    if (S.finestraPeso) S.finestraPeso.chiudi();
    if (!tieniVoce) { S.giroVoce++; silenzio(); }
    schermoAcceso(false);
    document.removeEventListener('visibilitychange', alCambioVisibilita);
    window.removeEventListener('hashchange', alCambioIndirizzo);
    if (osservatore) osservatore.disconnect();
    document.body.dataset.fase = '';
    document.body.classList.remove('in-pausa');
    if (smontaPrecedente === smontaQuesta) smontaPrecedente = null;
  }
  const smontaQuesta = () => smonta();
  smontaPrecedente = smontaQuesta;
  let osservatore = null;
  function alCambioIndirizzo() { smonta(); }
  window.addEventListener('hashchange', alCambioIndirizzo);

  // ---------- Copertina: il primo tocco sblocca voce e schermo acceso ----------
  impostaVoce(stato.impostazioni?.voce !== false);
  const fatte = serieFatte(c);
  riempi(radice, h('div', { class: 'pagina all-copertina' },
    h('h1', { class: 'titolo-medio', tabindex: '-1' }, c.nomeSeduta),
    h('p', { class: 'meta' }, nuova
      ? `${c.esercizi.length} ${c.esercizi.length === 1 ? 'esercizio' : 'esercizi'}`
      : `${fatte > 0 ? `Hai già fatto ${fatte} serie. ` : ''}Riprendi da ${nomeDi(corrente(c))}.`),
    h('p', { class: 'all-avviso' }, AVVISO_DOLORE),
    h('button', { class: 'btn btn-giallo btn-grande btn-blocco', type: 'button', onclick: avvia }, nuova ? 'Inizia' : 'Riprendi'),
    h('a', { class: 'btn btn-testo btn-blocco', href: '#/oggi' }, 'Torna a Oggi')));

  function avvia() {
    if (S.avviato || !S.vivo) return;
    S.avviato = true;
    sblocca();
    if (stato.impostazioni?.schermoAcceso !== false) schermoAcceso(true);
    if (nuova) { c.inizio = new Date().toISOString(); stato.inCorso = c; app.salva(); }
    if (c.fase === 'fine') { concludi([]); return; }
    costruisci();
    entra({ ripresa: !nuova });
    anima(passo);
    document.addEventListener('visibilitychange', alCambioVisibilita);
  }

  // ---------- Schermata dell'allenamento ----------
  const el = {};
  function costruisci() {
    el.esercizio = h('p', { class: 'all-esercizio' });
    el.serie = h('p', { class: 'all-serie' });
    el.termina = h('button', { class: 'btn-testa', type: 'button', onclick: termina }, 'Termina');
    el.voce = h('button', { class: 'btn-icona', type: 'button', 'aria-label': 'Voce guida', title: 'Voce guida', onclick: cambiaVoce }, iconaVoce());
    el.numero = h('span', { class: 'numero-gigante', 'aria-hidden': 'true' });
    el.svg = nuovoSvg('figura-svg');
    el.svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    el.senzaDisegno = h('p', { class: 'lead all-senza-disegno' }, 'Il disegno di questo esercizio arriverà presto');
    el.senzaDisegno.hidden = true; // h() non imposta hidden
    el.fase = h('p', { class: 'fase-parola' });
    el.conta = h('p', { class: 'conta' });
    el.barra = h('span');
    el.tacche = h('div', { class: 'tacche', 'aria-hidden': 'true' });
    el.indicazione = h('p', { class: 'indicazione-viva' });
    el.righe = h('ul', { class: 'prep-righe' });
    el.avviso = h('p', { class: 'all-avviso' }, AVVISO_DOLORE);
    el.legenda = h('ol', { class: 'legenda', 'aria-label': 'Le parti dell\'attrezzo, con i numeri del disegno' });
    el.legenda.hidden = true;
    el.comandi = h('div', { class: 'comandi' });
    el.pesoNoto = h('div', { class: 'all-peso-noto' });
    el.pannello = h('div', { class: 'all-pannello' },
      h('div', { class: 'all-stato' }, el.fase, el.conta),
      h('div', { class: 'barra-tempo', 'aria-hidden': 'true' }, el.barra),
      el.tacche, el.indicazione, el.righe, el.pesoNoto, el.avviso, el.legenda, el.comandi);
    el.annuncio = h('p', { class: 'solo-lettura', 'aria-live': 'polite' });
    el.sezione = h('section', { class: 'allenamento', 'aria-label': 'Allenamento in corso' },
      h('header', { class: 'all-testa' }, el.termina, h('div', { class: 'all-titolo' }, el.esercizio, el.serie),
        h('div', { class: 'all-icone' }, el.voce)),
      h('div', { class: 'all-palco' }, el.numero, el.svg, el.senzaDisegno),
      el.pannello, el.annuncio);
    riempi(radice, el.sezione);
    aggiornaVoce();
    // Telefono girato, legenda che compare: il disegno si rifà sul nuovo riquadro.
    if (typeof ResizeObserver === 'function') {
      osservatore = new ResizeObserver(() => {
        if (!S.fig || !S.ultima) return;
        if (Math.abs(rapportoDi(el.svg) - S.rapporto) <= 0.04) return;
        S.figChiave = '';
        figura(S.ultima.id, S.ultima.modo, S.ultima.d, S.ultima.sf, S.ultima.muscoli);
      });
      osservatore.observe(el.svg);
    }
  }

  function aggiornaVoce() {
    const attiva = stato.impostazioni?.voce !== false;
    el.voce.setAttribute('aria-pressed', String(attiva));
  }
  function cambiaVoce() {
    if (!stato.impostazioni) stato.impostazioni = {};
    const attiva = stato.impostazioni.voce === false;
    stato.impostazioni.voce = attiva;
    impostaVoce(attiva);
    app.salva();
    aggiornaVoce();
    if (attiva) { sblocca(); dici('voce_attiva'); }
  }

  // Disegno: si rifà quando cambia esercizio o modo, o quando il riquadro cambia forma.
  function figura(id, modo, d, sf = 0.75, muscoli = true) {
    const chiave = `${id}:${modo}`;
    const r = rapportoDi(el.svg);
    if (S.figChiave !== chiave || Math.abs(r - S.rapporto) > 0.04) {
      S.fig = creaDisegno(el.svg, id, { modo, rapporto: r });
      S.figChiave = chiave;
      S.rapporto = r;
    }
    S.ultima = { id, modo, d, sf, muscoli };
    S.fig.aggiorna(d, sf, { muscoli });
  }
  function posa(d, sf, muscoli) {
    if (!S.ultima) return;
    S.ultima.d = d; S.ultima.sf = sf; S.ultima.muscoli = muscoli;
    S.fig.aggiorna(d, sf, { muscoli });
  }

  function legenda(id) {
    const parti = id ? partiDi(id) : [];
    riempi(el.legenda, parti.map((p, i) => h('li', null,
      h('span', { class: 'leg-n', 'aria-hidden': 'true' }, String(i + 1)),
      h('span', { class: 'leg-testo' }, h('b', null, p.nome), h('span', null, p.cosa)))));
    el.legenda.hidden = !parti.length;
    el.sezione.classList.toggle('con-legenda', parti.length > 0);
    el.sezione.dataset.esercizio = parti.length && Object.prototype.hasOwnProperty.call(SCENE, id) ? SCENE[id].scena : '';
  }

  // Pulsanti di comando: dopo un cambio di fase ignorano i tocchi per ATTESA_TOCCO ms (doppio tocco).
  const bottone = (etichetta, classe, azione) => h('button', {
    class: `btn ${classe}`, type: 'button',
    onclick: () => { if (toccoValido(Date.now(), S.toccoDa)) azione(); },
  }, etichetta);

  // Dati della serie in corso (ritmo del giorno, ripetizioni, per lato).
  function datiSerie() {
    const x = corrente(c);
    const e = es();
    const ritmo = ritmoDellaSerie(e, x);
    const tenuta = ritmo.tenuta != null;
    const n = tenuta ? 1 : x.reps;
    const perLato = !!e.per_lato;
    return { x, e, ritmo, tenuta, n, perLato, durata: durataSerie(ritmo, n, perLato) };
  }

  const tempo = () => ((S.pausa ? S.pausaDa : Date.now()) - S.t0) / 1000;

  // ---------- Ingresso in una fase ----------
  // `auto`: passaggio non chiesto da un tocco (conto → serie, serie → domanda): il primo tocco di «Termina» resta valido.
  // `dire`: frasi da dire in «Prepara l'attrezzo» al posto di quelle solite (dopo «So già il mio peso»).
  function entra({ ripresa = false, prefisso = [], auto = false, dire = null } = {}) {
    if (!S.vivo) return;
    S.toccoDa = Date.now() + ATTESA_TOCCO;
    if (c.fase === 'fine') { concludi(prefisso); return; }
    const x = corrente(c);
    const e = es();
    // Esercizio sparito dal catalogo a seduta iniziata: si salta senza errori.
    if (!e && c.fase !== 'giudizio') { saltaEsercizio(c); app.salva(); entra({ ripresa, prefisso, auto }); return; }

    S.pausa = false;
    document.body.classList.remove('in-pausa');
    document.body.dataset.fase = c.fase;
    el.pannello.dataset.tipo = c.fase;
    el.sezione.scrollTop = 0;
    testo(el.esercizio, nomeDi(x));
    testo(el.numero, '');
    testo(el.conta, '');
    testo(el.indicazione, '');
    riempi(el.righe);
    riempi(el.pesoNoto);
    riempi(el.tacche);
    el.avviso.hidden = c.fase !== 'prepara';
    el.barra.style.transform = 'scaleX(0)';
    legenda(null);
    const haScena = !!e && Object.prototype.hasOwnProperty.call(SCENE, e.id);
    el.senzaDisegno.hidden = haScena;
    const miniatura = haScena ? SCENE[e.id].miniatura : 0;

    if (c.fase === 'prepara') {
      legenda(e.id); // prima la legenda: cambia l'altezza del riquadro del disegno
      figura(e.id, 'prepara', 0, 0.75, false);
      S.ta = 0;
      testo(el.serie, `Esercizio ${c.indice + 1} di ${c.esercizi.length}`);
      testo(el.fase, 'Prepara l\'attrezzo');
      testo(el.indicazione, 'Quando sei pronto, tocca «Inizia la serie».');
      riempi(el.righe, righePrepara(x, e).map((r) => h('li', null, r)));
      if (puoDireIlPeso(c, catalogo)) riempi(el.pesoNoto, bottone('So già il mio peso', 'btn-testo btn-peso-noto', apriPesoNoto));
      riempi(el.comandi, bottone('Salta esercizio', 'btn-contorno', salta), bottone('Inizia la serie', 'btn-forte btn-avanti', inizia));
      dici(...prefisso, ...(dire ?? frasiPrepara(x, FRASI)));
      testo(el.annuncio, dire ? `${nomeDi(x)}: si parte da ${descriviCarico(e, x.valore)}.` : `${nomeDi(x)}: prepara l'attrezzo.`);
    } else if (c.fase === 'conto' || c.fase === 'serie') {
      const d = datiSerie();
      figura(e.id, 'serie', 0, 0.75, true);
      testo(el.serie, d.perLato ? `${testoSerie(x)} · primo lato` : testoSerie(x));
      testo(el.indicazione, e.esecuzione?.[0] ?? '');
      if (c.fase === 'serie' && !d.tenuta) riempi(el.tacche, Array.from({ length: d.n }, () => h('span')));
      el.pausa = bottone('Pausa', 'btn-forte btn-avanti', () => pausa(!S.pausa));
      el.pausa.setAttribute('aria-pressed', 'false');
      riempi(el.comandi, bottone('Mi fermo qui', 'btn-contorno', fermati), el.pausa);
      S.t0 = Date.now();
      S.prima = -1;
      testo(el.annuncio, c.fase === 'conto' ? `${testoSerie(x)}: parto tra ${CONTO} secondi.` : `${testoSerie(x)}: via.`);
    } else if (c.fase === 'giudizio') {
      if (haScena) figura(e.id, 'serie', miniatura, 0.75, false);
      const reps = c.inAttesa?.reps ?? 0;
      const tenuta = e?.carico?.tipo === 'tenuta';
      testo(el.serie, testoSerie(x));
      testo(el.numero, tenuta ? '' : reps);
      testo(el.fase, 'Com\'è andata?');
      testo(el.conta, tenuta ? '' : `${reps} ${reps === 1 ? 'ripetizione' : 'ripetizioni'}`);
      if (e) testo(el.indicazione, maiuscola(descriviCarico(e, x.valore)));
      riempi(el.comandi, ...['facile', 'giusto', 'troppo'].map((g) => bottone(maiuscola(g), 'btn-forte btn-giudizio', () => rispondi(g))));
      dici(...prefisso, 'giudizio');
      testo(el.annuncio, 'Com\'è andata? Facile, giusto o troppo?');
    } else if (c.fase === 'recupero') {
      figura(e.id, 'serie', miniatura, 0.75, false);
      const v = vistaRecupero(c.recupero, c.recuperoTotale, Date.now());
      S.recFinito = v.finito;
      testo(el.serie, x.serie.length ? `${x.prova ? 'Serie di prova' : `Serie ${x.serie.length} di ${x.slot.serie}`} fatta` : testoSerie(x));
      testo(el.indicazione, testoProssima(x, e));
      riempi(el.righe, (e.esecuzione || []).map((r) => h('li', null, r)));
      riempi(el.comandi, bottone('Salta esercizio', 'btn-contorno', salta), bottone('Inizia la serie', 'btn-forte btn-avanti', inizia));
      if (ripresa) { if (v.finito) dici(...prefisso, 'rec_finito'); else if (prefisso.length) dici(...prefisso); }
      else dici(...prefisso, fraseRecupero(c));
      testo(el.annuncio, v.finito ? 'Quando sei pronto, inizia la serie.' : `Recupero consigliato: ${v.numero} secondi. Quando sei pronto, inizia la serie.`);
    }
    if (!auto) aggiornaTermina(false);
    disegna(0);
  }

  // ---------- Ciclo: un fotogramma ----------
  function passo(dt) {
    if (!S.vivo) { ferma(passo); return; }
    if (!el.sezione.isConnected) { smonta(); return; } // schermata lasciata senza cambio di indirizzo
    disegna(dt);
  }

  function disegna(dt) {
    const fase = c.fase;
    if (fase === 'prepara') {
      const e = es();
      if (!e) return;
      S.ta += dt;
      const r = ritmoDellaSerie(e, corrente(c));
      const p = posaAnteprima(r, S.ta);
      posa(p.d, sforzo(e.id, r, p), false);
    } else if (fase === 'conto') {
      const t = tempo();
      if (!S.pausa) { diciUltima(eventiConto(S.prima, t)); S.prima = t; }
      const v = vistaConto(t);
      testo(el.numero, v.numero);
      testo(el.conta, v.conta);
      testo(el.fase, S.pausa ? 'In pausa' : 'Preparati');
      el.barra.style.transform = `scaleX(${v.barra.toFixed(4)})`;
      if (!S.pausa && t >= CONTO) { partiSerie(c); app.salva(); entra({ auto: true }); }
    } else if (fase === 'serie') {
      disegnaSerie();
    } else if (fase === 'recupero') {
      const v = vistaRecupero(c.recupero, c.recuperoTotale, Date.now());
      testo(el.numero, v.numero);
      testo(el.conta, v.conta);
      testo(el.fase, v.fase);
      el.barra.style.transform = `scaleX(${v.barra.toFixed(4)})`;
      if (v.finito && !S.recFinito) {
        dici('rec_finito');
        testo(el.annuncio, 'Recupero finito. Quando sei pronto, inizia la serie.');
      }
      S.recFinito = v.finito;
    }
  }

  function disegnaSerie() {
    const d = datiSerie();
    const t = tempo();
    if (!S.pausa) {
      diciUltima(eventiSerie(d.ritmo, d.n, d.perLato, S.prima, t, serieFatte(c)));
      S.prima = t;
    }
    const st = statoSerie(d.ritmo, d.n, d.perLato, t);
    const durLato = d.durata / (d.perLato ? 2 : 1);
    const p = posaAlTempo(d.ritmo, Math.min(st.tLato, durLato - 1e-4));
    posa(p.d, sforzo(d.e.id, d.ritmo, p), true);
    testo(el.numero, d.tenuta ? st.resto : st.fatte);
    testo(el.conta, d.tenuta ? (st.resto === 1 ? '1 secondo' : `${st.resto} secondi`) : `${st.fatte} di ${d.n}`);
    if (d.perLato) testo(el.serie, `${testoSerie(d.x)} · ${st.lato === 1 ? 'primo' : 'secondo'} lato`);
    const tacche = el.tacche.children;
    for (let i = 0; i < tacche.length; i++) {
      tacche[i].classList.toggle('fatta', i < st.fatte);
      tacche[i].classList.toggle('ora', i === st.fatte && !st.finita);
    }
    const fasi = fasiDi(d.e);
    let parola;
    if (S.pausa) parola = 'In pausa';
    else if (st.finita) parola = 'Serie finita';
    else if (d.perLato && st.lato === 2 && st.tLato < 1.5) parola = 'Cambia lato';
    else if (d.tenuta) parola = fasi[0];
    else parola = p.ferma ? 'Fermo' : fasi[p.fase];
    testo(el.fase, parola);
    // La barra segue il movimento: si riempie nella prima fase e si svuota nel ritorno (le tenute: il tempo passato).
    const v = st.finita ? 0 : d.tenuta ? st.tLato / durLato : p.fase === 0 ? p.s : 1 - p.s;
    el.barra.style.transform = `scaleX(${v.toFixed(4)})`;
    if (!S.pausa && t >= d.durata + CODA) {
      fineSerie(c, statoSerie(d.ritmo, d.n, d.perLato, d.durata).fatte);
      app.salva();
      entra({ auto: true });
    }
  }

  // ---------- Azioni ----------
  function inizia() {
    if (c.fase !== 'prepara' && c.fase !== 'recupero') return;
    iniziaSerie(c);
    app.salva();
    entra();
  }

  // «So già il mio peso»: un foglio con il campo dei chili. Confermando, l'esercizio esce dalla prova
  // e si resta in «Prepara l'attrezzo» con le serie normali.
  function apriPesoNoto() {
    if (S.finestraPeso || !puoDireIlPeso(c, catalogo)) return;
    const x = corrente(c);
    const e = es();
    const errore = h('p', { class: 'acc-errore', role: 'alert' });
    const campo = h('input', {
      class: 'campo', id: 'peso-noto', type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done',
      placeholder: 'Per esempio 30', 'aria-describedby': 'peso-noto-aiuto',
    });
    const usa = () => {
      if (!S.finestraPeso) return;
      const r = leggiPesoNoto(campo.value, e, stato.profilo);
      if (!r.ok) { riempi(errore, r.messaggio); campo.focus(); return; }
      usaPesoNoto(c, stato, r.valore, { catalogo, adesso: new Date() });
      const f = S.finestraPeso;
      S.finestraPeso = null;
      f.chiudi();
      if (corrente(c) !== x || x.prova) return; // non applicato: la schermata resta com'era
      app.salva();
      entra({ dire: ['peso_noto'] });
      if (r.nota) app.avviso(r.nota);
    };
    campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); usa(); } });
    campo.addEventListener('input', () => riempi(errore));
    const serie = `Poi farai le serie della scheda: ${x.slot.serie} da ${x.slot.repMin} ripetizioni${e.per_lato ? ' per lato' : ''}, senza serie di prova.`;
    S.finestraPeso = apriFinestra({
      titolo: 'So già il mio peso',
      corpo: [
        h('label', { class: 'campo-etichetta', for: 'peso-noto' },
          perManubrio(e) ? `Quanti chili per manubrio usi per «${e.nome}»?` : `Quanti chili usi per «${e.nome}»?`),
        campo,
        errore,
        h('p', { class: 'sottotitolo', id: 'peso-noto-aiuto' }, serie),
      ],
      azioni: [
        h('button', { class: 'btn btn-secondario btn-blocco', type: 'button', onclick: () => S.finestraPeso?.chiudi() }, 'Annulla'),
        h('button', { class: 'btn btn-primario btn-blocco', type: 'button', onclick: usa }, 'Usa questo peso'),
      ],
      alChiudere: () => { S.finestraPeso = null; S.toccoDa = Date.now() + ATTESA_TOCCO; },
      attesaTocco: ATTESA_TOCCO,
    });
  }

  function salta() {
    if (c.fase !== 'prepara' && c.fase !== 'recupero') return;
    saltaEsercizio(c);
    app.salva();
    entra();
  }

  // «Mi fermo qui»: chiude subito con le ripetizioni contate; con zero non registra nulla e torna all'attesa.
  function fermati() {
    if (c.fase !== 'conto' && c.fase !== 'serie') return;
    let reps = 0;
    if (c.fase === 'serie') { const d = datiSerie(); reps = statoSerie(d.ritmo, d.n, d.perLato, tempo()).fatte; }
    fermaSerie(c, reps, Date.now());
    app.salva();
    entra({ ripresa: true });
  }

  const ctxGiudizio = () => ({ catalogo, profilo: stato.profilo, conScena: app.conScena, adesso: Date.now() });

  function rispondi(giudizio) {
    if (c.fase !== 'giudizio') return;
    const i = c.indice;
    const eraFissato = !!c.esercizi[i].fissato;
    giudica(c, giudizio, ctxGiudizio());
    const appena = c.esercizi[i].prova && !eraFissato && c.esercizi[i].fissato;
    app.salva();
    entra({ prefisso: appena ? ['peso_fissato'] : [] });
  }

  function pausa(on, { muta = false } = {}) {
    if (S.pausa === on || (c.fase !== 'conto' && c.fase !== 'serie')) return;
    if (on) S.pausaDa = Date.now();
    else S.t0 += Date.now() - S.pausaDa;
    S.pausa = on;
    document.body.classList.toggle('in-pausa', on);
    if (el.pausa) { testo(el.pausa, on ? 'Riprendi' : 'Pausa'); el.pausa.setAttribute('aria-pressed', String(on)); }
    if (!muta) dici(on ? 'pausa' : 'riprendi');
    else S.giroVoce++;
    disegna(0);
  }

  // Pagina in secondo piano o schermo spento durante il conto o la serie: si mette in pausa da sola.
  function alCambioVisibilita() {
    if (document.visibilityState === 'hidden' && !S.pausa && (c.fase === 'conto' || c.fase === 'serie')) {
      pausa(true, { muta: true });
      silenzio();
    }
  }

  // «Termina» col doppio tocco, come nella prova.
  function aggiornaTermina(attesa) {
    clearTimeout(S.timerTermina);
    S.terminaAlle = attesa ? Date.now() : 0;
    if (el.termina) testo(el.termina, attesa ? 'Tocca ancora' : 'Termina');
    if (attesa) S.timerTermina = setTimeout(() => aggiornaTermina(false), DOPPIO_TOCCO);
  }
  function termina() {
    if (!(S.terminaAlle && Date.now() - S.terminaAlle < DOPPIO_TOCCO)) { aggiornaTermina(true); return; }
    aggiornaTermina(false);
    // Sulla domanda la serie appena fatta non si perde: vale «giusto» (interrotta: troppo dura).
    registraInAttesa(c, ctxGiudizio());
    concludi([]);
  }

  // Nessuna serie fatta («Termina» subito, o tutti gli esercizi saltati): la seduta non entra nello storico.
  function scarta() {
    stato.inCorso = null;
    app.salva();
    smonta();
    app.avviso('Nessuna serie fatta: l\'allenamento non è stato salvato.');
    app.vai('#/oggi');
  }

  // ---------- Fine: chiusura in un solo salvataggio, poi il riepilogo ----------
  function concludi(prefisso) {
    if (!S.vivo) return;
    if (esitoTermina(c) === 'scarta') { scarta(); return; }
    const r = chiudiSeduta(c, stato, { catalogo, conScena: app.conScena, adesso: new Date() });
    applicaChiusura(stato, r);
    app.salva();
    smonta({ tieniVoce: true });
    const v = riepilogo(r, catalogo);
    history.replaceState({ riepilogo: v }, '');
    const titolo = disegnaRiepilogo(radice, app, v, Date.now() + ATTESA_TOCCO);
    const mio = ++S.giroVoce;
    inFila([...prefisso, v.voce], () => S.giroVoce === mio && titolo.isConnected);
    titolo.focus({ preventScroll: true });
  }
}
