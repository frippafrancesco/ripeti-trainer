// Avvio, dati vivi, catalogo, router a #/percorso e collegamento del service worker.
// Le schermate si caricano al bisogno: una che non si carica mostra «Qualcosa non ha funzionato» e l'errore va in console.
import { h, riempi } from './h.js';
import { carica, salva } from './store.js';
import { caricaCatalogo } from './catalogo.js';
import { idConScena, conTestiDelleScene } from './scene/registro.js';
import { generaPiano } from './piano.js';
import { sicurezzaOk } from './profilo.js';
import { destinazione } from './accesso.js';
import { icona, mostraAvviso } from './ui.js';

const { stato, rovinato, riparato } = carica();

const radice = document.getElementById('schermata');
const barra = document.getElementById('barra');

const SCHERMATE = {
  accoglienza: () => import('./schermate/accoglienza.js'),
  oggi: () => import('./schermate/oggi.js'),
  scheda: () => import('./schermate/vista-piano.js'),
  guarda: () => import('./schermate/guarda.js'),
  allenamento: () => import('./schermate/allenamento.js'),
  progressi: () => import('./schermate/progressi.js'),
  esercizio: () => import('./schermate/progressi.js'), // usa mostraEsercizio
  impostazioni: () => import('./schermate/impostazioni.js'),
};
const SENZA_BARRA = new Set(['accoglienza', 'allenamento', 'guarda']);
const VOCI = [
  { nome: 'oggi', testo: 'Oggi' },
  { nome: 'scheda', testo: 'Scheda' },
  { nome: 'progressi', testo: 'Progressi' },
  { nome: 'impostazioni', testo: 'Impostazioni' },
];

const app = {
  stato,
  catalogo: [],
  conScena: idConScena(),
  rovinato,
  // Ogni modifica vera passa da qui: si segna l'ora della modifica.
  // Restituisce false se il telefono non ha salvato.
  salva() {
    stato.modificatoIl = Date.now();
    return salva(stato);
  },
  vai(percorso) {
    if (location.hash === percorso) render();
    else location.hash = percorso;
  },
  rigeneraPiano(profilo) {
    stato.profilo = profilo;
    stato.piano = generaPiano(profilo, new Date(), app.catalogo, app.conScena);
    stato.inCorso = null;
    app.salva();
  },
  avviso(testo) { mostraAvviso(testo); },
  // Sostituisce tutto lo stato vivo (import, cancellazione) senza perdere il riferimento condiviso.
  sostituisciStato(nuovo) {
    for (const k of Object.keys(stato)) delete stato[k];
    Object.assign(stato, nuovo);
    app.rovinato = false;
    return app.salva();
  },
};

let giro = 0;

function percorsoCorrente() {
  const pezzi = (location.hash.replace(/^#\/?/, '') || '').split('/');
  let arg = null;
  try { arg = pezzi[1] ? decodeURIComponent(pezzi[1]) : null; } catch { arg = null; }
  return { nome: pezzi[0] || '', arg };
}

function schermataErrore() {
  return h('div', { class: 'pagina' },
    h('h1', { class: 'titolo' }, 'Qualcosa non ha funzionato'),
    h('p', { class: 'lead' }, 'I tuoi dati sono al sicuro. Prova a tornare a Oggi; se capita ancora, esporta una copia dalle Impostazioni.'),
    h('a', { class: 'btn btn-primario', href: '#/oggi' }, 'Torna a Oggi'));
}

function schermataSenzaCatalogo() {
  return h('div', { class: 'pagina' },
    h('h1', { class: 'titolo' }, 'Non riesco a caricare gli esercizi.'),
    h('p', { class: 'lead' }, 'Controlla la connessione e riapri l\'app.'),
    h('button', { class: 'btn btn-primario', type: 'button', onclick: () => location.reload() }, 'Riprova'));
}

function segnaVoceAttiva(nome) {
  const attiva = nome === 'esercizio' ? 'progressi' : nome;
  for (const a of barra.querySelectorAll('a')) {
    if (a.dataset.voce === attiva) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

// Ogni schermata parte senza fase: l'allenamento la imposta da sé (accento e colore della barra).
function azzeraFase() {
  document.body.dataset.fase = '';
  document.body.classList.remove('in-pausa');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', '#17191C');
}

// Un modulo che non si importa lascia l'errore in console e restituisce null.
async function caricaModulo(prendi) {
  try { return await prendi(); } catch (e) { console.error('Schermata non caricata:', e); return null; }
}

async function render() {
  const mio = ++giro;
  const corrente = percorsoCorrente();
  const { arg } = corrente;
  azzeraFase();

  if (app.rovinato) {
    document.body.classList.add('senza-barra');
    window.scrollTo(0, 0);
    riempi(radice);
    const modulo = await caricaModulo(() => import('./schermate/rovinati.js'));
    if (mio !== giro) return;
    try {
      if (!modulo) throw new Error('Schermata dei dati rovinati non disponibile');
      modulo.mostra(radice, app);
    } catch (e) {
      console.error(e);
      riempi(radice, schermataErrore());
    }
    return;
  }

  const nome = destinazione(corrente.nome, stato, Object.keys(SCHERMATE));
  if (nome !== corrente.nome) history.replaceState(null, '', '#/' + nome);
  // Profilo senza scheda utilizzabile (dati vecchi o importati a mano): si rigenera in silenzio,
  // ma solo con la sicurezza a posto.
  if (stato.profilo && sicurezzaOk(stato.sicurezza)
    && (!stato.piano || !Array.isArray(stato.piano.sedute) || !stato.piano.sedute.length)) {
    try { app.rigeneraPiano(stato.profilo); } catch (e) { console.error(e); }
  }

  document.body.classList.toggle('senza-barra', SENZA_BARRA.has(nome));
  segnaVoceAttiva(nome);
  window.scrollTo(0, 0);
  riempi(radice);

  const modulo = await caricaModulo(SCHERMATE[nome]);
  if (mio !== giro) return; // nel frattempo si è cambiata schermata
  try {
    const mostra = modulo && (nome === 'esercizio' ? modulo.mostraEsercizio : modulo.mostra);
    if (typeof mostra !== 'function') throw new Error(`La schermata «${nome}» non si può mostrare`);
    await mostra(radice, app, arg);
  } catch (e) {
    console.error(e);
    if (mio === giro) riempi(radice, schermataErrore());
  }
  if (mio !== giro) return;
  radice.focus({ preventScroll: true });
  controllaAggiornamento();
}

// ---------- Service worker e aggiornamenti ----------
let inAttesa = null;
let bannerAggiorna = null;

function controllaAggiornamento() {
  const puoi = inAttesa && !stato.inCorso && !SENZA_BARRA.has(percorsoCorrente().nome);
  if (puoi && !bannerAggiorna) {
    bannerAggiorna = h('div', { class: 'aggiorna', role: 'status' },
      h('span', null, 'C\'è una nuova versione'),
      h('button', {
        class: 'btn', type: 'button',
        onclick: () => inAttesa && inAttesa.postMessage({ tipo: 'SALTA_ATTESA' }),
      }, 'Aggiorna'));
    document.body.appendChild(bannerAggiorna);
  } else if (!puoi && bannerAggiorna) {
    bannerAggiorna.remove();
    bannerAggiorna = null;
  }
}

async function avviaServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // In sviluppo (localhost) il service worker si attiva solo con ?sw, per non servire file vecchi.
  const locale = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (locale && !new URLSearchParams(location.search).has('sw')) return;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    const guarda = (w) => {
      if (navigator.serviceWorker.controller) { inAttesa = w; controllaAggiornamento(); }
    };
    if (reg.waiting) guarda(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nuovo = reg.installing;
      if (!nuovo) return;
      nuovo.addEventListener('statechange', () => { if (nuovo.state === 'installed') guarda(nuovo); });
    });
    let ricaricato = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (ricaricato || !inAttesa) return; // la prima installazione non ricarica nulla
      ricaricato = true;
      location.reload();
    });
  } catch (e) {
    console.error('Service worker non registrato', e);
  }
}

// ---------- Avvio ----------
// Il catalogo si carica prima del primo disegno: tutte le schermate ne hanno bisogno.
async function avvia() {
  avviaServiceWorker();
  try {
    app.catalogo = conTestiDelleScene(await caricaCatalogo());
  } catch (e) {
    console.error(e);
    document.body.classList.add('senza-barra');
    riempi(radice, schermataSenzaCatalogo());
    return;
  }
  riempi(barra, h('div', { class: 'barra-interno' },
    VOCI.map((v) => h('a', { href: '#/' + v.nome, 'data-voce': v.nome }, icona(v.nome, 24), v.testo))));
  window.addEventListener('hashchange', render);
  if (!location.hash) history.replaceState(null, '', stato.profilo ? '#/oggi' : '#/accoglienza');
  render();
  if (riparato) mostraAvviso('Alcuni dati salvati non si leggevano e li ho tolti. L\'originale è conservato a parte.');
}

avvia();
