// Progressi: totali, record, elenco degli esercizi fatti e dettaglio con il grafico del massimale stimato.
import { h, riempi } from '../h.js';
import { kg as fmtKg, dataBreve, chiaveGiorno } from '../formato.js';
import { trovaEsercizio } from '../catalogo.js';
import { lunedi, settimaneDiFila } from '../calendario.js';
import { record, elencoEsercizi, storiaEsercizio, volumeTra, chiaveVoce } from '../statistiche.js';
import { lineaSVG } from '../grafico.js';
import { icona } from '../ui.js';

const RECORD_VISIBILI = 6;

function nomeDi(app, id) {
  return trovaEsercizio(id, app.catalogo)?.nome ?? id;
}

function aggiungiGiorni(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function numeroIt(n) {
  return Math.round(n).toLocaleString('it-IT', { useGrouping: 'always' });
}

function frasePrimaSerie(serie) {
  return serie.map((s) => (s.kg > 0 ? `${s.reps} × ${fmtKg(s.kg)} kg` : `${s.reps} rip.`)).join(', ');
}

function testoRecord(r) {
  return r.tipo === 'carico' ? `${fmtKg(r.valore)} kg` : `${r.valore} ripetizioni`;
}

function statistica(valore, etichetta, nota) {
  return h('div', { class: 'prog-stat' },
    h('div', { class: 'prog-stat-valore numero-grande' }, valore),
    h('div', { class: 'prog-stat-etichetta' }, etichetta),
    nota ? h('div', { class: 'prog-stat-nota' }, nota) : null);
}

export function mostra(radice, app) {
  const st = app.stato;
  const oggi = new Date();
  const storico = st.storico;

  if (!storico.length) {
    riempi(radice, h('div', { class: 'pagina prog' },
      h('h1', { class: 'titolo-medio' }, 'Progressi'),
      h('div', { class: 'scheda prog-vuoto' },
        h('p', { class: 'prog-vuoto-titolo' }, 'Ancora niente da mostrare'),
        h('p', { class: 'sottotitolo' }, 'Dopo il primo allenamento qui trovi i tuoi record, i carichi e l\'andamento di ogni esercizio.'),
        h('a', { class: 'btn btn-primario btn-blocco', href: '#/oggi' }, 'Vai a Oggi'))));
    return;
  }

  // Volume: questa settimana (da lunedì) contro la precedente.
  const lunQuesta = lunedi(oggi);
  const chiaveQuesta = chiaveGiorno(lunQuesta);
  const chiavePrec = chiaveGiorno(aggiungiGiorni(lunQuesta, -7));
  const chiaveProssima = chiaveGiorno(aggiungiGiorni(lunQuesta, 7));
  const volQuesta = volumeTra(storico, chiaveQuesta, chiaveProssima, app.catalogo);
  const volPrec = volumeTra(storico, chiavePrec, chiaveQuesta, app.catalogo);
  let confronto = 'Settimana scorsa: nessun allenamento con i pesi';
  if (volQuesta === 0) {
    confronto = volPrec > 0 ? 'Nessun allenamento con i pesi questa settimana' : 'Nessun allenamento con i pesi nelle ultime due settimane';
  } else if (volPrec > 0) {
    const diff = Math.round(((volQuesta - volPrec) / volPrec) * 100);
    confronto = diff === 0 ? 'Come la settimana scorsa' : `${diff > 0 ? '+' : '−'}${Math.abs(diff)}% sulla settimana scorsa`;
  }

  const fila = settimaneDiFila(st.profilo, storico, oggi);
  const tuttiRecord = record(storico)
    .sort((a, b) => (a.chiave < b.chiave ? 1 : a.chiave > b.chiave ? -1 : 0));
  let tutti = false;
  const boxRecord = h('div', null);
  const disegnaRecord = () => {
    const visti = tutti ? tuttiRecord : tuttiRecord.slice(0, RECORD_VISIBILI);
    riempi(boxRecord,
      h('ul', { class: 'prog-record' }, visti.map((r) => h('li', null,
        h('a', { class: 'prog-record-riga', href: `#/esercizio/${encodeURIComponent(r.esercizioId)}` },
          h('span', { class: 'prog-record-nome' }, nomeDi(app, r.esercizioId)),
          h('span', { class: 'prog-record-valore' }, testoRecord(r)),
          h('span', { class: 'prog-record-data' }, dataBreve(r.chiave)))))),
      tuttiRecord.length > RECORD_VISIBILI
        ? h('button', { type: 'button', class: 'btn btn-testo', onclick: () => { tutti = !tutti; disegnaRecord(); } },
          tutti ? 'Mostra meno' : `Mostra tutti (${tuttiRecord.length})`)
        : null);
  };
  disegnaRecord();

  const esercizi = elencoEsercizi(storico);
  riempi(radice, h('div', { class: 'pagina prog' },
    h('h1', { class: 'titolo-medio' }, 'Progressi'),
    h('div', { class: 'prog-stats' },
      statistica(String(storico.length), storico.length === 1 ? 'seduta fatta' : 'sedute fatte'),
      statistica(String(fila), fila === 1 ? 'settimana di fila' : 'settimane di fila'),
      statistica(numeroIt(volQuesta), 'kg questa settimana', confronto)),
    tuttiRecord.length
      ? h('section', { class: 'scheda prog-sezione' }, h('h2', { class: 'prog-titolo' }, 'Record personali'), boxRecord)
      : null,
    h('section', { class: 'prog-sezione' },
      h('h2', { class: 'prog-titolo' }, 'Esercizi'),
      h('ul', { class: 'prog-esercizi' }, esercizi.map((e) => {
        const migliore = e.migliore
          ? `${e.migliore.reps} × ${fmtKg(e.migliore.kg)} kg`
          : `${e.migliorReps} ripetizioni`;
        return h('li', null, h('a', { class: 'prog-esercizio', href: `#/esercizio/${encodeURIComponent(e.esercizioId)}` },
          h('span', { class: 'prog-esercizio-testo' },
            h('span', { class: 'prog-esercizio-nome' }, nomeDi(app, e.esercizioId)),
            h('span', { class: 'prog-esercizio-dati' },
              h('span', null, `Migliore: ${migliore}`),
              e.massimale !== null ? h('span', null, `Massimale stimato: ${fmtKg(Math.round(e.massimale * 10) / 10)} kg`) : null),
            h('span', { class: 'prog-esercizio-data' }, `${e.sedute} ${e.sedute === 1 ? 'volta' : 'volte'}, ultima ${dataBreve(e.ultimaChiave)}`)),
          h('span', { class: 'prog-vai', 'aria-hidden': 'true' }, icona('indietro', 20))));
      }))),
  ));
}

export function mostraEsercizio(radice, app, id) {
  const st = app.stato;
  let idPulito = id;
  try { idPulito = decodeURIComponent(id); } catch { /* resta com'è */ }
  const storia = idPulito ? storiaEsercizio(st.storico, idPulito) : [];
  const conosciuto = !!idPulito && (!!trovaEsercizio(idPulito, app.catalogo) || storia.length > 0);
  const nome = conosciuto ? nomeDi(app, idPulito) : 'Esercizio non trovato';

  const indietro = h('a', { class: 'btn btn-testo prog-indietro', href: '#/progressi' }, icona('indietro', 20), 'Progressi');
  if (!storia.length) {
    riempi(radice, h('div', { class: 'pagina prog' }, indietro,
      h('h1', { class: 'titolo-medio' }, nome),
      h('div', { class: 'scheda prog-vuoto' },
        h('p', { class: 'sottotitolo' }, conosciuto ? 'Non hai ancora fatto questo esercizio.' : 'L\'indirizzo non corrisponde a nessun esercizio.'))));
    return;
  }

  const conCarico = storia.some((r) => r.massimale !== null);
  const punti = conCarico
    ? storia.filter((r) => r.massimale !== null).map((r) => ({ x: r.chiave, y: Math.round(r.massimale * 10) / 10 }))
    : storia.map((r) => ({ x: r.chiave, y: r.migliorReps }));
  const grafico = lineaSVG(punti, { larghezza: 360, altezza: 210, unita: conCarico ? 'kg' : 'ripetizioni' });

  const sue = record(st.storico).filter((r) => r.esercizioId === idPulito);
  const sedute = st.storico
    .filter((v) => (v.esercizi ?? []).some((e) => e.esercizioId === idPulito))
    .slice()
    .sort((a, b) => new Date(b.fine ?? b.inizio) - new Date(a.fine ?? a.inizio));

  riempi(radice, h('div', { class: 'pagina prog' }, indietro,
    h('h1', { class: 'titolo-medio' }, nome),
    sue.length
      ? h('div', { class: 'riga prog-pillole' }, sue.map((r) =>
        h('span', { class: 'pillola pillola-accento' }, `Record ${testoRecord(r)}, ${dataBreve(r.chiave)}`)))
      : null,
    h('section', { class: 'scheda prog-sezione' },
      h('h2', { class: 'prog-titolo' }, conCarico ? 'Massimale stimato' : 'Ripetizioni migliori'),
      h('div', { class: 'prog-grafico' }, grafico),
      conCarico ? h('p', { class: 'prog-nota' }, 'Calcolato dalla serie migliore di ogni allenamento (formula di Epley). È una stima, non un tentativo massimale.') : null),
    h('section', { class: 'prog-sezione' },
      h('h2', { class: 'prog-titolo' }, 'Allenamenti'),
      h('ul', { class: 'prog-sedute' }, sedute.map((v) => {
        const voci = v.esercizi.filter((e) => e.esercizioId === idPulito);
        const serie = voci.flatMap((e) => e.serie);
        return h('li', { class: 'scheda prog-seduta' },
          h('span', { class: 'prog-seduta-data' }, dataBreve(chiaveVoce(v))),
          h('p', { class: 'prog-seduta-serie' }, frasePrimaSerie(serie)));
      })))));
}
