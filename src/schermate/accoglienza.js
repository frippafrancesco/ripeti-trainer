// Accoglienza: le domande iniziali, le domande di sicurezza e la creazione della scheda.
// Serve anche per «Rifai le domande»: con un profilo salvato riparte dalle risposte salvate.
// I testi della sicurezza sono da far rivedere a un legale prima della vendita.
import { h, riempi } from '../h.js';
import { icona, conferma } from '../ui.js';
import { chiaveGiorno, kg } from '../formato.js';
import { ZONE, COLORI_ELASTICO, ATTREZZI_CASA } from '../catalogo.js';
import { giorniPossibili, MINUTI, profiloValido, sicurezzaOk } from '../profilo.js';
import { testoConservazione } from '../store.js';
import { applicaSicurezza } from '../accesso.js';
import { importaCopia, riquadroErrore, chiediConservazione } from './impostazioni.js';
import {
  rispostePartendoDa, passiDa, passoValido, normalizzaOrario, leggiPesoNuovo,
  costruisciProfilo, costruisciSicurezza, serveConfermaMedico, puoiCreare,
  rispondi, spuntaMedico, puoSalvarePerDopo, perdeLaSeduta, TESTI_SICUREZZA,
} from '../domande.js';

const OBIETTIVI = [
  ['tonificare', 'Tonificare'],
  ['dimagrire', 'Dimagrire'],
  ['forza', 'Diventare più forte'],
  ['stare-meglio', 'Stare meglio'],
];
// Su cosa puntare: titolo e una riga di spiegazione.
const FOCUS = [
  ['equilibrio', ['Tutto il corpo', 'Lavori tutti i muscoli in modo equilibrato.']],
  ['gambe-glutei', ['Gambe e glutei', 'Più esercizi per gambe e glutei, meno per la parte alta.']],
];
const LIVELLI = [
  ['principiante', 'Comincio adesso o ricomincio'],
  ['intermedio', 'Mi alleno da qualche mese'],
  ['esperto', 'Mi alleno da anni'],
];
const LUOGHI = [['casa', 'A casa'], ['palestra', 'In palestra']];
const NOMI_ATTREZZI = {
  manubri: 'Manubri', elastico: 'Elastici', panca: 'Panca', 'sbarra-trazioni': 'Sbarra per le trazioni', tappetino: 'Tappetino',
};
const NOMI_ZONE = {
  spalla: 'Spalla', schiena: 'Schiena', ginocchio: 'Ginocchio', 'polso-gomito': 'Polso o gomito', anca: 'Anca', collo: 'Collo',
};
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const DOMANDE = TESTI_SICUREZZA;

// ---------- Pezzi di interfaccia ----------
// `testo` è il titolo, oppure [titolo, riga di spiegazione].
function scelta(testo, selezionata, alClic, tipo = 'radio') {
  const [titolo, sotto] = Array.isArray(testo) ? testo : [testo, null];
  return h('button', { class: 'scelta', type: 'button', role: tipo, 'aria-checked': String(!!selezionata), onclick: alClic },
    h('span', { class: 'scelta-testo' }, h('span', { class: 'scelta-titolo' }, titolo),
      sotto ? h('span', { class: 'scelta-sotto' }, sotto) : null),
    h('span', { class: 'scelta-spunta' }, icona('check', 14)));
}

function chip(testo, attivo, alClic, tipo = 'checkbox') {
  return h('button', { class: 'chip', type: 'button', role: tipo, 'aria-checked': String(!!attivo), onclick: alClic }, testo);
}

// Gruppo di scelte singole: cambia l'aria-checked sul posto, senza ridisegnare (il fuoco resta dov'è).
function gruppo(opzioni, leggi, scrivi, costruisci, classe, etichetta) {
  const nodi = [];
  const segna = () => opzioni.forEach(([v], i) => nodi[i].setAttribute('aria-checked', String(leggi() === v)));
  opzioni.forEach(([v, testo], i) => {
    nodi.push(costruisci(testo, leggi() === v, () => { scrivi(v); segna(); aggiorna(); }, 'radio'));
  });
  return h('div', { class: classe, role: 'radiogroup', 'aria-label': etichetta }, nodi);
}

function interruttore(lista, valore, nodo) {
  const i = lista.indexOf(valore);
  if (i >= 0) lista.splice(i, 1); else lista.push(valore);
  nodo.setAttribute('aria-checked', String(i < 0));
}

// ---------- Stato della schermata ----------
let r = null;
let passo = 0;
let modifica = false;
let radiceCorrente = null;
let appCorrente = null;
let avantiNodo = null;
let creaNodo = null;
let indietroNodo = null;
let casellaMedico = null;
let sezioniDinamiche = [];

const oggiChiave = () => chiaveGiorno(new Date());

// Dopo ogni cambio: riaccende o spegne i pulsanti e rifà le parti che dipendono dalle risposte.
function aggiorna() {
  const id = passiDa(r)[passo];
  if (avantiNodo) avantiNodo.disabled = !passoValido(id, r);
  if (creaNodo) creaNodo.disabled = !puoiCreare(r);
  for (const f of sezioniDinamiche) f();
}

// Una parte della schermata che dipende dalle risposte: si rifà solo quando cambia la sua chiave,
// così il fuoco su pulsanti e campi vicini non si perde.
function sezione(contenitore, chiave, disegnaDentro) {
  let ultima = null;
  sezioniDinamiche.push(() => {
    const k = chiave();
    if (k === ultima) return;
    ultima = k;
    riempi(contenitore, disegnaDentro());
  });
}

// ---------- Passi ----------
function passoAttrezzi() {
  const manubri = h('div', { class: 'colonna acc-sezione' });
  const elastici = h('div', { class: 'colonna acc-sezione' });

  const pastiglie = h('div', { class: 'chips', 'aria-label': 'Pesi inseriti' });
  const errore = h('p', { class: 'acc-errore', role: 'alert' });
  const campo = h('input', {
    class: 'campo', id: 'peso-nuovo', type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done',
    placeholder: 'Per esempio 4 o 4,5', 'aria-label': 'Peso di un manubrio, in chilogrammi',
  });
  const disegnaPastiglie = () => riempi(pastiglie, r.manubriKg.map((k) => h('button', {
    class: 'chip chip-peso', type: 'button', 'aria-label': `Togli ${kg(k)} kg`,
    onclick: () => { r.manubriKg = r.manubriKg.filter((x) => x !== k); disegnaPastiglie(); aggiorna(); },
  }, `${kg(k)} kg`, icona('chiudi', 14))));
  const aggiungi = () => {
    const esito = leggiPesoNuovo(campo.value, r.manubriKg);
    riempi(errore, esito.esito === 'rifiutato' ? esito.messaggio : '');
    if (esito.esito === 'rifiutato') return;
    r.manubriKg = esito.lista;
    campo.value = '';
    disegnaPastiglie();
    aggiorna();
    campo.focus({ preventScroll: true });
  };
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } });
  campo.addEventListener('input', () => riempi(errore, ''));

  const coloriNodi = COLORI_ELASTICO.map((c) => chip(maiuscola(c), r.elastici.includes(c), (e) => {
    interruttore(r.elastici, c, e.currentTarget); aggiorna();
  }));

  // L'aiuto sotto i pesi si accende e si spegne senza rifare la sezione.
  const aiutoPesi = h('p', { class: 'acc-nota' }, 'Serve almeno un peso. Tocca un peso per toglierlo.');
  sezione(manubri, () => r.attrezzi.includes('manubri'), () => {
    if (!r.attrezzi.includes('manubri')) return null;
    disegnaPastiglie();
    return [
      h('label', { class: 'campo-etichetta', for: 'peso-nuovo' }, 'Quanto pesano i tuoi manubri? Scrivi un peso alla volta.'),
      h('div', { class: 'riga' }, campo, h('button', { class: 'btn btn-secondario', type: 'button', onclick: aggiungi }, 'Aggiungi')),
      errore,
      pastiglie,
      aiutoPesi,
    ];
  });
  sezione(elastici, () => r.attrezzi.includes('elastico'), () => (r.attrezzi.includes('elastico') ? [
    h('p', { class: 'campo-etichetta' }, 'Che elastici hai? Dal più leggero al più duro.'),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Colori degli elastici' }, coloriNodi),
  ] : null));
  sezioniDinamiche.push(() => { aiutoPesi.hidden = r.manubriKg.length > 0; });

  const opzioni = ATTREZZI_CASA.map((a) => scelta(NOMI_ATTREZZI[a], r.attrezzi.includes(a), (e) => {
    interruttore(r.attrezzi, a, e.currentTarget); aggiorna();
  }, 'checkbox'));
  return [
    h('p', { class: 'acc-nota' }, 'Il corpo libero c\'è sempre: non devi segnare niente. Segna solo quello che hai in casa.'),
    h('div', { class: 'scelte', role: 'group', 'aria-label': 'Attrezzi di casa' }, opzioni),
    manubri, elastici,
  ];
}

function passoOrario() {
  const giorni = giorniPossibili(r.livello);
  return [
    h('p', { class: 'campo-etichetta' }, 'Giorni a settimana'),
    gruppo(giorni.map((g) => [g, String(g)]), () => r.giorniSettimana, (v) => { r.giorniSettimana = v; }, chip, 'chips', 'Giorni a settimana'),
    h('p', { class: 'acc-nota' }, 'È anche il minimo per dire che la settimana è andata.'),
    h('p', { class: 'campo-etichetta' }, 'Minuti per seduta'),
    gruppo(MINUTI.map((m) => [m, String(m)]), () => r.minuti, (v) => { r.minuti = v; }, chip, 'chips', 'Minuti per seduta'),
  ];
}

function passoZone() {
  const nessuno = () => r.zoneScelte && r.zone.length === 0;
  const nodi = ZONE.map((z) => chip(NOMI_ZONE[z], r.zone.includes(z), (e) => {
    interruttore(r.zone, z, e.currentTarget);
    r.zoneScelte = r.zone.length > 0;
    nodoNessuno.setAttribute('aria-checked', 'false');
    aggiorna();
  }));
  const nodoNessuno = chip('Nessuno', nessuno(), () => {
    r.zone = []; r.zoneScelte = true;
    nodi.forEach((n) => n.setAttribute('aria-checked', 'false'));
    nodoNessuno.setAttribute('aria-checked', 'true');
    aggiorna();
  });
  return [h('div', { class: 'chips', role: 'group', 'aria-label': 'Dolori o limiti' }, [...nodi, nodoNessuno])];
}

function passoSicurezza() {
  const sotto = h('div', { class: 'colonna acc-sezione' });
  const maggiorenne = scelta('Ho almeno 18 anni', r.sic.maggiorenne, (e) => {
    r.sic.maggiorenne = !r.sic.maggiorenne;
    e.currentTarget.setAttribute('aria-checked', String(r.sic.maggiorenne));
    aggiorna();
  }, 'checkbox');

  const domande = DOMANDE.map(([chiave, testo]) => {
    const si = h('button', { type: 'button', 'aria-pressed': String(r.sic[chiave] === true) }, 'Sì');
    const no = h('button', { type: 'button', 'aria-pressed': String(r.sic[chiave] === false) }, 'No');
    const scrivi = (v) => { rispondi(r, chiave, v); si.setAttribute('aria-pressed', String(v === true)); no.setAttribute('aria-pressed', String(v === false)); aggiorna(); };
    si.addEventListener('click', () => scrivi(true));
    no.addEventListener('click', () => scrivi(false));
    return h('div', { class: 'colonna domanda-sicurezza', role: 'group', 'aria-label': testo },
      h('p', { class: 'campo-etichetta' }, testo),
      h('div', { class: 'segmenti' }, si, no));
  });

  const medico = h('div', { class: 'colonna acc-sezione' });
  sezione(sotto, () => r.sic.maggiorenne, () => (r.sic.maggiorenne ? domande : h('div', { class: 'banner banner-attenzione' }, icona('info', 20),
    h('div', { class: 'banner-testo' },
      h('p', null, 'Ripeti è pensata per persone maggiorenni. Senza questa conferma non posso creare la scheda: mi fermo qui.')))));
  const dopo = h('button', { class: 'btn btn-secondario btn-blocco', type: 'button', onclick: () => salvaPerDopo() },
    'Salva le risposte e torna più tardi');
  sezioniDinamiche.push(() => {
    dopo.hidden = !puoSalvarePerDopo(r);
    if (casellaMedico) casellaMedico.setAttribute('aria-checked', String(r.confermaMedico));
  });
  sezione(medico, () => `${r.sic.maggiorenne}${serveConfermaMedico(r)}`, () => (r.sic.maggiorenne && serveConfermaMedico(r) ? [
    h('div', { class: 'banner banner-attenzione', role: 'alert' }, icona('info', 20),
      h('div', { class: 'banner-testo' },
        h('p', null, h('strong', null, 'Prima di cominciare parlane con il tuo medico. Quando l\'hai fatto, torna qui e conferma.')))),
    (casellaMedico = scelta('Ne ho parlato con il medico e posso allenarmi', r.confermaMedico, () => { spuntaMedico(r, !r.confermaMedico); aggiorna(); }, 'checkbox')),
    dopo,
  ] : null));
  return [maggiorenne, sotto, medico];
}

function passi() {
  return {
    obiettivo: {
      titolo: 'Qual è il tuo obiettivo?',
      corpo: () => gruppo(OBIETTIVI, () => r.obiettivo, (v) => { r.obiettivo = v; }, scelta, 'scelte', 'Obiettivo'),
    },
    focus: {
      titolo: 'Su cosa vuoi puntare?',
      corpo: () => gruppo(FOCUS, () => r.focus, (v) => { r.focus = v; }, scelta, 'scelte', 'Su cosa vuoi puntare'),
    },
    livello: {
      titolo: 'A che punto sei?',
      corpo: () => gruppo(LIVELLI, () => r.livello, (v) => { r.livello = v; normalizzaOrario(r); }, scelta, 'scelte', 'Livello'),
    },
    dove: {
      titolo: 'Dove ti alleni?',
      corpo: () => gruppo(LUOGHI, () => r.luogo, (v) => { r.luogo = v; }, scelta, 'scelte', 'Dove ti alleni'),
    },
    attrezzi: { titolo: 'Che attrezzi hai a casa?', corpo: passoAttrezzi },
    orario: { titolo: 'Quanto tempo hai?', corpo: passoOrario },
    zone: { titolo: 'Hai dolori o limiti?', aiuto: 'Scegli tutte le zone che vuoi proteggere: eviterò gli esercizi che le caricano.', corpo: passoZone },
    sicurezza: { titolo: 'Prima di cominciare', aiuto: 'Poche domande per allenarti in sicurezza.', corpo: passoSicurezza },
  };
}

// ---------- Salvataggio ----------
// Profilo e sicurezza si calcolano senza toccare lo stato.
function calcola() {
  const stato = appCorrente.stato;
  const oggi = oggiChiave();
  const profilo = costruisciProfilo(r, oggi, stato.profilo);
  const sicurezza = costruisciSicurezza(r, oggi, stato.sicurezza);
  if (!profiloValido(profilo)) throw new Error('Profilo non valido');
  return { profilo, sicurezza };
}

// Rifare le domande toglie sempre la seduta in corso: con almeno una serie fatta si chiede prima, con lo stesso
// testo delle Impostazioni. Vero se si può andare avanti.
async function lasciaLaSeduta() {
  if (!perdeLaSeduta(appCorrente.stato, null, oggiChiave())) return true;
  return conferma({
    titolo: 'Allenamento in corso',
    testo: 'Hai un allenamento in corso: se continui lo perdi. Continuo?',
    ok: 'Continua', pericolo: true,
  });
}

// Con il medico da sentire il profilo si salva lo stesso, ma senza scheda: un piano vecchio non resta
// accanto a risposte nuove. Alla conferma successiva il router rigenera la scheda.
async function salvaPerDopo() {
  if (!puoSalvarePerDopo(r)) return;
  if (!(await lasciaLaSeduta())) return;
  const stato = appCorrente.stato;
  let calcolato;
  try { calcolato = calcola(); } catch (e) { console.error(e); appCorrente.avviso('Non sono riuscito a salvare le risposte. Riprova.'); return; }
  stato.profilo = calcolato.profilo;
  stato.sicurezza = calcolato.sicurezza;
  applicaSicurezza(stato); // qui la sicurezza non è mai a posto: niente scheda né seduta, carichi e storico restano
  appCorrente.salva();
  appCorrente.avviso('Risposte salvate. Quando hai parlato con il medico, torna qui e conferma.');
  appCorrente.vai('#/oggi');
}

function attesa(inAttesa) {
  if (creaNodo) creaNodo.disabled = inAttesa || !puoiCreare(r);
  if (indietroNodo) indietroNodo.disabled = inAttesa;
}

async function crea() {
  if (!puoiCreare(r)) return;
  attesa(true);
  if (!(await lasciaLaSeduta())) { attesa(false); return; }
  const stato = appCorrente.stato;
  const prima = { profilo: stato.profilo, sicurezza: stato.sicurezza, piano: stato.piano, inCorso: stato.inCorso };
  try {
    const { profilo, sicurezza } = calcola();
    if (!sicurezzaOk(sicurezza)) throw new Error('Sicurezza non a posto');
    stato.sicurezza = sicurezza;
    appCorrente.rigeneraPiano(profilo); // salva una volta sola; carichi e storico restano
  } catch (e) {
    console.error(e);
    Object.assign(stato, prima);
    attesa(false);
    appCorrente.avviso('Non sono riuscito a creare la scheda. Riprova.');
    return;
  }
  await chiediConservazione(appCorrente);
  if (stato.conservazione.concessa === true) { appCorrente.vai('#/scheda'); return; }
  const installata = (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone;
  riempi(radiceCorrente, h('div', { class: 'pagina acc' },
    h('div', { class: 'acc-corpo' },
      h('h1', { class: 'titolo', tabindex: '-1' }, 'La tua scheda è pronta'),
      h('div', { class: 'banner banner-attenzione' }, icona('info', 20),
        h('div', { class: 'banner-testo' }, h('p', null, testoConservazione(stato.conservazione.concessa, installata))))),
    h('div', { class: 'acc-piede' },
      h('a', { class: 'btn btn-primario btn-grande', href: '#/scheda' }, 'Vai alla scheda'))));
  radiceCorrente.querySelector('.titolo')?.focus({ preventScroll: true });
}

// Solo alla prima domanda di un'app vuota: chi cambia telefono (o ha cancellato tutto) riparte da una copia.
function copiaEsistente() {
  const esito = h('div', { class: 'colonna' });
  return h('div', { class: 'colonna acc-sezione' },
    h('button', {
      class: 'btn btn-testo btn-blocco', type: 'button',
      onclick: () => importaCopia(appCorrente, (testo) => riempi(esito, testo ? riquadroErrore(testo) : null)),
    }, 'Ho già una copia dei miei dati'),
    esito);
}

// ---------- Disegno ----------
function disegna() {
  const elenco = passiDa(r);
  const totale = elenco.length;
  passo = Math.max(0, Math.min(passo, totale - 1));
  const id = elenco[passo];
  const p = passi()[id];
  const ultimo = passo === totale - 1;
  sezioniDinamiche = [];
  avantiNodo = null;
  creaNodo = null;
  casellaMedico = null;

  const corpo = p.corpo();
  const indietro = indietroNodo = h('button', {
    class: 'btn btn-testo', type: 'button', 'aria-label': 'Indietro',
    onclick: () => {
      if (passo > 0) { passo -= 1; disegna(); } else appCorrente.vai('#/oggi');
    },
  }, icona('indietro', 20), 'Indietro');

  let piede;
  if (ultimo) {
    creaNodo = h('button', { class: 'btn btn-primario btn-grande', type: 'button', onclick: crea }, 'Crea la mia scheda');
    piede = creaNodo;
  } else {
    avantiNodo = h('button', {
      class: 'btn btn-primario btn-grande', type: 'button',
      onclick: () => { if (passoValido(id, r)) { passo += 1; disegna(); } },
    }, 'Avanti');
    piede = avantiNodo;
  }

  const titolo = h('h1', { class: 'titolo', tabindex: '-1' }, p.titolo);
  riempi(radiceCorrente, h('div', { class: 'pagina acc' },
    h('div', { class: 'acc-testa' },
      (passo === 0 && !modifica) ? h('span') : indietro,
      h('span', { class: 'sottotitolo acc-conto' }, `Domanda ${passo + 1} di ${totale}`)),
    h('div', {
      class: 'acc-avanzamento', role: 'progressbar', 'aria-label': 'Avanzamento',
      'aria-valuemin': '0', 'aria-valuemax': String(totale), 'aria-valuenow': String(passo + 1),
    }, h('div')),
    h('div', { class: 'acc-corpo' }, titolo, p.aiuto ? h('p', { class: 'sottotitolo acc-aiuto' }, p.aiuto) : null, corpo,
      (passo === 0 && !modifica) ? copiaEsistente() : null),
    h('div', { class: 'acc-piede' }, piede)));
  radiceCorrente.querySelector('.acc-avanzamento > div').style.width = `${Math.round(((passo + 1) / totale) * 100)}%`;
  aggiorna();
  titolo.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

export function mostra(radice, app) {
  radiceCorrente = radice;
  appCorrente = app;
  modifica = !!app.stato.profilo;
  r = rispostePartendoDa(app.stato.profilo, app.stato.sicurezza);
  passo = 0;
  disegna();
}
