// Impostazioni: scheda e risposte, voce e schermo, sicurezza, dati (conservazione, copia, importazione,
// cancellazione), versione. Usata anche dalla schermata dei dati rovinati (importaCopia).
import { h, riempi } from '../h.js';
import { icona, conferma } from '../ui.js';
import { chiaveGiorno, dataBreve } from '../formato.js';
import { CHIAVE, statoVuoto, esporta, importa, nomeFileEsportazione, testoConservazione } from '../store.js';
import { serveIlMedico, sicurezzaOk, eData } from '../profilo.js';
import { cambiaSicurezza, perdeLaSeduta, TESTI_SICUREZZA } from '../domande.js';
import { impostaVoce, silenzio, schermoAcceso, schermoAccesoDisponibile } from '../voce.js';
import { VERSIONE_APP } from '../versione.js';

const OBIETTIVI = { tonificare: 'Tonificare', dimagrire: 'Dimagrire', forza: 'Diventare più forte', 'stare-meglio': 'Stare meglio' };
const NON_TOCCATI = 'I tuoi dati di adesso non sono stati toccati.';

function interruttore(nome, sotto, valore, alCambio) {
  const input = h('input', { type: 'checkbox', role: 'switch', checked: !!valore });
  input.addEventListener('change', () => alCambio(input.checked));
  return h('label', { class: 'interruttore' },
    h('span', { class: 'int-testo' }, h('b', null, nome), sotto ? h('small', null, sotto) : null),
    input, h('span', { class: 'int-pista', 'aria-hidden': 'true' }));
}

function installata() {
  return (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || !!globalThis.navigator?.standalone;
}

// Lo stato è cambiato per intero (copia importata, cancellazione): la voce si ferma e lo schermo torna libero.
function fermaVoceESchermo(app) {
  silenzio();
  impostaVoce(app.stato.impostazioni?.voce !== false);
  schermoAcceso(false);
}

const haDati = (st) => !!st.profilo || !!st.sicurezza || !!st.piano || st.storico.length > 0 || Object.keys(st.carichi).length > 0 || !!st.inCorso;
const MAX_COPIA = 5 * 1024 * 1024;

// Chiede al telefono di conservare i dati, una volta sola (dopo la prima scheda o dopo un'importazione, che non
// porta con sé la conservazione di un altro telefono). Non lancia mai.
export async function chiediConservazione(app) {
  const stato = app.stato;
  if (stato.conservazione && stato.conservazione.chiestaIl) return;
  let concessa = false;
  try { concessa = (await navigator.storage?.persist?.()) === true; } catch { concessa = false; }
  stato.conservazione = { chiestaIl: new Date().toISOString(), concessa };
  app.salva();
}

export function riquadroErrore(errore) {
  return h('div', { class: 'banner banner-attenzione', role: 'alert' }, icona('info', 20),
    h('div', { class: 'banner-testo' }, h('p', null, errore), h('p', null, NON_TOCCATI)));
}

// Legge un file di copia e, dopo conferma, sostituisce i dati. Se il file non va bene i dati di adesso
// restano come sono: l'errore (così com'è) va a `mostraErrore(errore)`, oppure in un avviso breve.
// Usata anche dalla schermata dei dati rovinati.
export function importaCopia(app, mostraErrore = null) {
  const errore = (testo) => {
    if (mostraErrore) mostraErrore(testo);
    else app.avviso(`${testo} ${NON_TOCCATI}`);
  };
  // Il campo sta nel documento (nascosto): alcune versioni di Safari su iPhone ignorano il clic su un campo staccato.
  for (const vecchio of document.querySelectorAll('input.scelta-copia')) vecchio.remove();
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.className = 'scelta-copia nascosto';
  document.body.appendChild(input);
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    if (mostraErrore) mostraErrore(null);
    if (file.size > MAX_COPIA) { errore('Il file è troppo grande per essere una copia di Ripeti (oltre 5 MB).'); return; }
    let testo;
    try { testo = await file.text(); } catch { errore('Non riesco a leggere il file.'); return; }
    const r = importa(testo, app.stato.conservazione);
    if (!r.ok) { errore(r.errore); return; }
    if (haDati(app.stato) && !app.rovinato) {
      const ok = await conferma({
        titolo: 'Importare questa copia?',
        testo: 'I dati che hai adesso su questo telefono verranno sostituiti da quelli della copia.',
        ok: 'Importa', pericolo: true,
      });
      if (!ok) return;
    }
    const salvato = app.sostituisciStato(r.stato) !== false;
    fermaVoceESchermo(app);
    if (salvato) chiediConservazione(app);
    app.avviso(!salvato
      ? 'Non sono riuscito a salvare la copia: lo spazio del telefono è pieno.'
      : r.tolti
      ? `Copia importata. ${r.tolti === 1 ? 'Una voce illeggibile è stata saltata' : `${r.tolti} voci illeggibili sono state saltate`}.`
      : 'Copia importata');
    app.vai(r.stato.profilo ? '#/oggi' : '#/accoglienza');
  });
  input.click();
}

function scaricaCopia(app) {
  const blob = new Blob([esporta(app.stato)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeFileEsportazione(new Date());
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  app.avviso('Copia scaricata');
}

async function cancellaTutto(app) {
  const si = await conferma({
    titolo: 'Cancellare tutto?',
    testo: 'Scheda, storico e carichi verranno eliminati da questo telefono. Se non hai una copia, non si possono recuperare.',
    ok: 'Cancella tutto', pericolo: true,
  });
  if (!si) return;
  try { localStorage.removeItem(CHIAVE); localStorage.removeItem(CHIAVE + '.rovinato'); } catch { /* niente da fare */ }
  app.sostituisciStato(statoVuoto());
  fermaVoceESchermo(app);
  app.avviso('Dati cancellati');
  app.vai('#/accoglienza');
}

// ---------- Sicurezza ----------
function sezioneSicurezza(app) {
  const st = app.stato;
  if (!st.sicurezza) {
    return h('div', { class: 'imp-blocco' },
      h('p', { class: 'testo-info' }, 'Le risposte di sicurezza non ci sono: rifai le domande per creare la scheda.'),
      h('a', { class: 'btn btn-secondario btn-blocco', href: '#/accoglienza' }, 'Rifai le domande'));
  }

  const coppie = new Map();
  const domande = TESTI_SICUREZZA.map(([chiave, testo]) => {
    const si = h('button', { type: 'button', 'aria-pressed': 'false' }, 'Sì');
    const no = h('button', { type: 'button', 'aria-pressed': 'false' }, 'No');
    coppie.set(chiave, { si, no });
    si.addEventListener('click', () => applica({ domanda: chiave, valore: true }));
    no.addEventListener('click', () => applica({ domanda: chiave, valore: false }));
    return h('div', { class: 'colonna domanda-sicurezza', role: 'group', 'aria-label': testo },
      h('p', { class: 'campo-etichetta' }, testo),
      h('div', { class: 'segmenti' }, si, no));
  });

  const casella = h('button', {
    class: 'scelta', type: 'button', role: 'checkbox', 'aria-checked': 'false',
    onclick: () => applica({ medico: casella.getAttribute('aria-checked') !== 'true' }),
  },
  h('span', { class: 'scelta-testo' }, h('span', { class: 'scelta-titolo' }, 'Ne ho parlato con il medico e posso allenarmi')),
  h('span', { class: 'scelta-spunta' }, icona('check', 14)));
  const dataConferma = h('p', { class: 'acc-nota' });
  const chiuso = h('p', { class: 'acc-nota', role: 'status' });
  const medico = h('div', { class: 'colonna acc-sezione' },
    h('div', { class: 'banner banner-attenzione' }, icona('info', 20),
      h('div', { class: 'banner-testo' },
        h('p', null, h('strong', null, 'Prima di allenarti parlane con il tuo medico. Quando l\'hai fatto, conferma qui.')))),
    casella, dataConferma, chiuso);

  const maggiorenne = h('div', { class: 'colonna acc-sezione' },
    h('div', { class: 'banner banner-attenzione' }, icona('info', 20),
      h('div', { class: 'banner-testo' }, h('p', null, 'Manca la conferma che hai almeno 18 anni: senza, non c\'è una scheda.'))),
    h('a', { class: 'btn btn-secondario btn-blocco', href: '#/accoglienza' }, 'Rifai le domande'));

  const disegna = () => {
    const s = st.sicurezza;
    for (const [chiave, { si, no }] of coppie) {
      si.setAttribute('aria-pressed', String(s[chiave] === true));
      no.setAttribute('aria-pressed', String(s[chiave] === false));
    }
    const serve = serveIlMedico(s);
    const data = eData(s.confermaMedicoIl) ? s.confermaMedicoIl : null;
    medico.classList.toggle('nascosto', !serve);
    casella.setAttribute('aria-checked', String(serve && data !== null));
    dataConferma.classList.toggle('nascosto', !(serve && data));
    dataConferma.textContent = data ? `Confermato il ${dataBreve(data)}.` : '';
    const adulta = s.maggiorenne === true;
    chiuso.classList.toggle('nascosto', sicurezzaOk(s) || !adulta);
    chiuso.textContent = sicurezzaOk(s) || !adulta ? '' : 'Finché non confermi, Oggi resta chiuso e la scheda non c\'è.';
    maggiorenne.classList.toggle('nascosto', adulta);
  };

  const applica = async (cambio) => {
    const oggi = chiaveGiorno(new Date());
    if (perdeLaSeduta(st, cambio, oggi)) {
      const ok = await conferma({
        titolo: 'Allenamento in corso',
        testo: 'Hai un allenamento in corso: se continui lo perdi. Continuo?',
        ok: 'Continua', pericolo: true,
      });
      if (!ok) { disegna(); return; }
    }
    const { rigenera } = cambiaSicurezza(st, cambio, oggi);
    if (rigenera) {
      // Come l'accoglienza: carichi e storico restano, la scheda si rifà dalle risposte di sempre.
      try { app.rigeneraPiano(st.profilo); app.avviso('La scheda è di nuovo pronta.'); } catch (e) { console.error(e); app.salva(); }
    } else app.salva();
    disegna();
  };

  disegna();
  return h('div', { class: 'imp-blocco' }, domande, maggiorenne, medico);
}

export function mostra(radice, app) {
  const { stato } = app;
  const { profilo, impostazioni } = stato;
  const salvaImp = () => app.salva();

  const riassunto = profilo
    ? `${OBIETTIVI[profilo.obiettivo] ?? ''}${profilo.focus === 'gambe-glutei' ? ' · gambe e glutei' : ''} · ${profilo.giorniSettimana} giorni · ${profilo.minuti} minuti`
    : '';
  const rifai = async () => {
    const haSost = Object.keys(stato.piano?.sostituzioni ?? {}).length > 0;
    if (haSost) {
      const ok = await conferma({
        titolo: 'Rifare le domande?',
        testo: 'Quando la scheda si rifà, i cambi di esercizio si perdono. Storico e carichi restano.',
        ok: 'Continua',
      });
      if (!ok) return;
    }
    app.vai('#/accoglienza');
  };

  const esito = h('div', { class: 'colonna' });
  const mostraErrore = (testo) => riempi(esito, testo ? riquadroErrore(testo) : null);

  riempi(radice, h('div', { class: 'pagina' },
    h('h1', { class: 'titolo' }, 'Impostazioni'),

    h('section', { class: 'gruppo' },
      h('h2', { class: 'gruppo-titolo' }, 'La tua scheda'),
      h('div', { class: 'scheda' },
        h('div', { class: 'imp-blocco' },
          h('p', null, riassunto),
          h('button', { class: 'btn btn-secondario btn-blocco', type: 'button', onclick: rifai }, 'Rifai le domande')))),

    h('section', { class: 'gruppo' },
      h('h2', { class: 'gruppo-titolo' }, 'Allenamento'),
      h('div', { class: 'scheda' },
        interruttore('Voce guida', 'Dice a voce cosa fare e quando riposare.', impostazioni.voce !== false, (v) => {
          impostazioni.voce = v; salvaImp(); impostaVoce(v);
        }),
        schermoAccesoDisponibile()
          ? interruttore('Schermo acceso durante la seduta', 'Non si spegne mentre ti alleni.', impostazioni.schermoAcceso !== false, (v) => {
            impostazioni.schermoAcceso = v; salvaImp();
          })
          : null)),

    h('section', { class: 'gruppo' },
      h('h2', { class: 'gruppo-titolo' }, 'Sicurezza'),
      h('div', { class: 'scheda' }, sezioneSicurezza(app))),

    h('section', { class: 'gruppo' },
      h('h2', { class: 'gruppo-titolo' }, 'I tuoi dati'),
      h('div', { class: 'scheda' },
        h('div', { class: 'imp-blocco' },
          h('p', { class: 'testo-info' }, testoConservazione(stato.conservazione?.concessa ?? null, installata())),
          h('button', { class: 'btn btn-secondario btn-blocco', type: 'button', onclick: () => scaricaCopia(app) }, 'Esporta una copia'),
          h('button', { class: 'btn btn-secondario btn-blocco', type: 'button', onclick: () => importaCopia(app, mostraErrore) }, 'Importa una copia'),
          esito),
        h('div', { class: 'imp-blocco' },
          h('button', { class: 'btn btn-pericolo btn-blocco', type: 'button', onclick: () => cancellaTutto(app) }, 'Cancella tutto')))),

    h('section', { class: 'gruppo' },
      h('h2', { class: 'gruppo-titolo' }, 'Informazioni'),
      h('div', { class: 'scheda' },
        h('div', { class: 'imp-blocco testo-info' },
          h('p', null, h('strong', null, 'I tuoi dati restano su questo telefono. '), 'Nessuno li riceve. Niente account, niente abbonamento.'),
          h('p', null, 'Ripeti non sostituisce il parere di un medico. Se senti dolore, fermati.'),
          h('p', null, `Versione ${VERSIONE_APP}`))))));
}
