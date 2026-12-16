// Testi e scelte di Oggi, Guarda e Scheda. Modulo puro: niente DOM, la data arriva come parametro.
import { trovaEsercizio } from './catalogo.js';
import { descriviCarico } from './progressione.js';
import { minutiStimati } from './calendario.js';
import { ritmoPer, tipoRitmo, testoRitmo } from './ritmo.js';
import { fasiDi } from './scene/registro.js';
import { esercizioDelloSlot, esercizioAmmesso } from './piano.js';
import { sicurezzaOk } from './profilo.js';

const eTenuta = (es) => es?.carico?.tipo === 'tenuta';
const perLato = (es) => (es?.per_lato ? ' per lato' : '');
const secondiDi = (n) => `${n} ${n === 1 ? 'secondo' : 'secondi'}`;

// «3 serie da 10», per un esercizio di una seduta pronta (creaSeduta o seduta in corso).
export function testoSerieOggi(x, es) {
  const serie = x.slot?.serie ?? 0;
  // In prova le serie non sono un numero fisso: il carico si fissa alla prima serie «giusto».
  if (eTenuta(es)) {
    const sec = typeof x.valore === 'number' ? x.valore : es.ripetizioni?.secondi;
    return x.prova
      ? `Serie di prova da ${secondiDi(sec)}${perLato(es)}`
      : `${serie} serie da ${secondiDi(sec)}${perLato(es)}`;
  }
  return x.prova
    ? `Serie di prova da ${x.reps} ripetizioni${perLato(es)}`
    : `${serie} serie da ${x.reps}${perLato(es)}`;
}

// «3 × 10-15» per la scheda settimanale.
export function testoSerieScheda(slot, es) {
  if (eTenuta(es)) return `${slot.serie} × ${secondiDi(es.ripetizioni?.secondi)}${perLato(es)}`;
  const rip = slot.repMin === slot.repMax ? `${slot.repMin}` : `${slot.repMin}-${slot.repMax}`;
  return `${slot.serie} × ${rip}${perLato(es)}`;
}

const PRIMA_VOLTA = {
  kg: 'Prima volta: troviamo il tuo peso',
  elastico: 'Prima volta: troviamo il tuo elastico',
  tenuta: 'Prima volta: troviamo il tuo tempo',
};

// Il carico da mostrare: «Prima volta…» finché non è fissato, poi quello suggerito. Le tenute dicono già i secondi nelle serie.
export function testoCaricoOggi(x, es) {
  const tipo = es?.carico?.tipo;
  if (tipo === 'corpo') return 'A corpo libero';
  if (x.prova) return PRIMA_VOLTA[tipo] ?? null;
  if (tipo === 'tenuta') return null;
  return descriviCarico(es, x.valore);
}

// Le righe dell'elenco di Oggi; un esercizio che non è più nel catalogo si salta.
export function righeSeduta(c, catalogo) {
  const righe = [];
  for (const x of c?.esercizi ?? []) {
    const es = trovaEsercizio(x.esercizioId, catalogo || []);
    if (!es) continue;
    righe.push({ id: es.id, nome: es.nome, serie: testoSerieOggi(x, es), carico: testoCaricoOggi(x, es) });
  }
  return righe;
}

const RIFAI = { testo: 'Rifai le domande', href: '#/accoglienza' };

// Il riquadro di Oggi e della Scheda quando la sicurezza non è a posto, con il motivo giusto; null se è a posto.
// { motivo: 'mancante'|'minorenne'|'medico', titolo, testo, azioni: [{ testo, href }] }
export function bloccoSicurezza(sicurezza) {
  if (sicurezzaOk(sicurezza)) return null;
  if (!sicurezza || typeof sicurezza !== 'object') {
    return { motivo: 'mancante', titolo: 'Mancano le risposte di sicurezza.', testo: null, azioni: [RIFAI] };
  }
  if (sicurezza.maggiorenne !== true) {
    return { motivo: 'minorenne', titolo: 'Per usare l\'app devi avere almeno 18 anni.', testo: null, azioni: [RIFAI] };
  }
  return {
    motivo: 'medico',
    titolo: 'Prima di allenarti parlane con il tuo medico.',
    testo: 'Dalle tue risposte è meglio sentirlo prima di cominciare. Quando l\'hai fatto, conferma dalle risposte e la scheda si apre.',
    azioni: [{ testo: 'Rivedi le risposte', href: '#/accoglienza' }, { testo: 'Vai alle Impostazioni', href: '#/impostazioni' }],
  };
}

// Cosa mostra Oggi: il blocco della sicurezza, la scheda vuota o la seduta.
// `seduta` è il risultato di creaSeduta (null se non c'è nulla da fare); `inCorso` è stato.inCorso.
export function statoOggi({ sicurezzaOk, inCorso, seduta, fattoOggi }) {
  if (!sicurezzaOk) return { vista: 'sicurezza', riprendi: false, ricomincia: false, avvisoFatto: false };
  if (inCorso) return { vista: 'seduta', riprendi: true, ricomincia: true, avvisoFatto: false };
  if (!seduta) return { vista: 'vuota', riprendi: false, ricomincia: false, avvisoFatto: false };
  return { vista: 'seduta', riprendi: false, ricomincia: false, avvisoFatto: !!fattoOggi };
}

// Minuti stimati (ai 5) per gli esercizi che la seduta fa davvero; 0 se non si può dire.
export function minutiDellaSeduta(piano, c) {
  if (!piano || !c || !Array.isArray(piano.sedute)) return 0;
  const del = piano.sedute.find((s) => s.id === c.sedutaId);
  if (!del) return 0;
  const chiavi = new Set((c.esercizi ?? []).map((x) => x.slotChiave));
  return minutiStimati({ slot: (del.slot ?? []).filter((s) => chiavi.has(s.chiave)) });
}

// Ritmo di oggi per un esercizio: 'impara' o 'controllo', i tempi e la frase che li racconta.
export function ritmoDiOggi(es, storico, oggi) {
  const tipo = tipoRitmo(storico, es.id, oggi);
  const ritmo = ritmoPer(es, tipo);
  return { tipo, ritmo, testo: testoRitmo(ritmo, fasiDi(es)) };
}

// Gli esercizi che una seduta del piano fa davvero, con lo stesso filtro di creaSeduta (nel catalogo, con scena,
// attrezzi e zone a posto): [{ slot, es }]. La Scheda mostra questi, così non promette ciò che Oggi non darebbe.
export function eserciziDellaSeduta(seduta, piano, profilo, catalogo, conScena) {
  const fuori = [];
  if (!seduta || !profilo) return fuori;
  for (const slot of seduta.slot ?? []) {
    const es = trovaEsercizio(esercizioDelloSlot(piano, slot), catalogo || []);
    if (es && esercizioAmmesso(es, profilo, conScena)) fuori.push({ slot, es });
  }
  return fuori;
}
