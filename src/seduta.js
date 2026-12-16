// Seduta in corso come macchina a stati, chiusura e «una cosa migliorata» (specifica 4.3 e 4.4). Modulo puro:
// niente DOM, l'orario arriva sempre come parametro. Le funzioni di passaggio modificano `c` e lo restituiscono;
// fuori dalla fase giusta non cambiano nulla.
import { trovaEsercizio, COLORI_ELASTICO } from './catalogo.js';
import { prossimaSeduta } from './calendario.js';
import { esercizioDelloSlot, esercizioAmmesso } from './piano.js';
import { tipoRitmo } from './ritmo.js';
import { partenza, valoreValido, passoProva, proponi, descriviCarico, gradino, scalaDi } from './progressione.js';
import { nuovoRecupero } from './timer.js';
import { chiaveGiorno, kg as formatoKg } from './formato.js';

export const CONTO = 3;
export const CODA = 1;
export const RIP_PROVA = 8;
export const RECUPERO_PROVA = 60;

const GIUDIZI = ['facile', 'giusto', 'troppo'];
const eTenuta = (es) => es?.carico?.tipo === 'tenuta';
const numero = (n) => (typeof n === 'number' && Number.isFinite(n) ? n : null);
const intero = (n) => Math.max(0, Math.round(Number(n) || 0));
const ammessoDa = (catalogo, profilo, conScena) => (id) => {
  const es = trovaEsercizio(id, catalogo || []);
  return !!es && esercizioAmmesso(es, profilo, conScena);
};

// Prossima seduta del piano, con gli esercizi che ci sono ancora e sono ammessi; null se non resta nulla.
export function creaSeduta(stato, ctx) {
  const { piano, storico = [], carichi = {}, profilo } = stato;
  const { catalogo, conScena, adesso } = ctx;
  if (!piano || !Array.isArray(piano.sedute) || !piano.sedute.length) return null;
  const seduta = prossimaSeduta(piano, storico);
  if (!seduta) return null;
  const esercizi = [];
  for (const slot of seduta.slot || []) {
    const id = esercizioDelloSlot(piano, slot);
    const es = trovaEsercizio(id, catalogo || []);
    if (!es || !esercizioAmmesso(es, profilo, conScena)) continue;
    const carico = carichi?.[id];
    const prova = !carico;
    const repMin = slot.repMin;
    const repMax = slot.repMax;
    let valore;
    let reps;
    if (prova) {
      valore = partenza(es, profilo);
      reps = eTenuta(es) ? 1 : RIP_PROVA;
    } else {
      valore = valoreValido(es, profilo, carico.valore);
      reps = Math.min(repMax, Math.max(repMin, numero(carico.reps) ?? repMin));
    }
    esercizi.push({
      esercizioId: id,
      slotChiave: slot.chiave,
      slot: { serie: slot.serie, repMin, repMax, recupero: slot.recupero },
      ritmo: tipoRitmo(storico, id, adesso),
      prova,
      fissato: !prova,
      aggiustamenti: 0,
      provatoId: null,
      valore,
      reps,
      serie: [],
    });
  }
  if (!esercizi.length) return null;
  return {
    sedutaId: seduta.id,
    nomeSeduta: seduta.nome,
    inizio: adesso.toISOString(),
    indice: 0,
    fase: 'prepara',
    recupero: null,
    recuperoTotale: 0,
    inAttesa: null,
    esercizi,
  };
}

export function corrente(c) {
  return c.esercizi[c.indice];
}

export function iniziaSerie(c) {
  if (c.fase !== 'prepara' && c.fase !== 'recupero') return c;
  c.fase = 'conto';
  c.recupero = null;
  return c;
}

export function partiSerie(c) {
  if (c.fase === 'conto') c.fase = 'serie';
  return c;
}

export function fineSerie(c, reps) {
  if (c.fase !== 'serie') return c;
  c.fase = 'giudizio';
  c.inAttesa = { reps: intero(reps) };
  return c;
}

function prossimo(c) {
  c.inAttesa = null;
  c.recupero = null;
  if (c.indice + 1 < c.esercizi.length) {
    c.indice += 1;
    c.fase = 'prepara';
  } else {
    c.fase = 'fine';
  }
  return c;
}

function recupera(c, secondi, adesso) {
  c.fase = 'recupero';
  c.recupero = nuovoRecupero(secondi, adesso);
  c.recuperoTotale = secondi;
  return c;
}

export function giudica(c, giudizio, ctx) {
  if (c.fase !== 'giudizio' || !c.inAttesa || !GIUDIZI.includes(giudizio)) return c;
  const { catalogo, profilo, conScena, adesso } = ctx;
  const x = corrente(c);
  const es = trovaEsercizio(x.esercizioId, catalogo || []);
  const kgSerie = es?.carico?.tipo === 'kg' ? numero(x.valore) ?? 0 : 0;
  // Una serie interrotta vale «troppo», anche in prova: la risposta data resta registrata così com'è.
  const interrotta = !eTenuta(es) && c.inAttesa.reps < x.reps;
  x.serie.push({ reps: c.inAttesa.reps, valore: x.valore, kg: kgSerie, giudizio, fattaAlle: new Date(adesso).toISOString() });
  c.inAttesa = null;
  // L'ultimo esercizio provato davvero: se la prova si interrompe dopo un cambio di variante, vale questo.
  x.provatoId = x.esercizioId;

  if (x.prova) {
    if (x.fissato || !es) return prossimo(c);
    const r = passoProva(es, { valore: x.valore, aggiustamenti: x.aggiustamenti }, interrotta ? 'troppo' : giudizio,
      { profilo, catalogo, ammesso: ammessoDa(catalogo, profilo, conScena) });
    const cambiato = r.esercizioId !== x.esercizioId;
    x.esercizioId = r.esercizioId;
    x.valore = r.valore;
    x.aggiustamenti = r.aggiustamenti;
    if (r.fissato) {
      x.fissato = true;
      return prossimo(c);
    }
    if (cambiato) {
      c.fase = 'prepara';
      c.recupero = null;
      return c;
    }
    return recupera(c, RECUPERO_PROVA, adesso);
  }
  if (x.serie.length < x.slot.serie) return recupera(c, x.slot.recupero, adesso);
  return prossimo(c);
}

// «So già il mio peso»: si può dire solo in «Prepara l'attrezzo», per un esercizio ancora in prova, con il carico
// in chili e prima di qualsiasi serie.
export function puoDireIlPeso(c, catalogo) {
  const x = c?.fase === 'prepara' ? corrente(c) : null;
  if (!x || !x.prova || x.fissato || x.serie.length > 0) return false;
  return trovaEsercizio(x.esercizioId, catalogo || [])?.carico?.tipo === 'kg';
}

// Applica il peso detto dalla persona (un valore della scala dell'attrezzo, già letto con leggiPesoNoto): l'esercizio
// esce dalla prova e la seduta prosegue con le serie della scheda, partendo dal minimo delle ripetizioni (come dopo una
// prova finita). Il peso entra subito anche nei carichi: resta per la volta dopo anche se l'esercizio si salta o la
// seduta non si salva. Fuori dalle condizioni di puoDireIlPeso, o con un valore fuori scala, non cambia nulla.
export function usaPesoNoto(c, stato, valore, ctx) {
  const { catalogo, adesso } = ctx;
  if (!puoDireIlPeso(c, catalogo)) return c;
  const x = corrente(c);
  const es = trovaEsercizio(x.esercizioId, catalogo || []);
  const scala = scalaDi(es, stato.profilo);
  if (typeof valore !== 'number' || !scala || !scala.includes(valore)) return c;
  x.prova = false;
  x.fissato = true;
  x.valore = valore;
  x.reps = x.slot.repMin;
  stato.carichi = {
    ...(stato.carichi || {}),
    [es.id]: { valore, reps: x.reps, fissato: true, motivo: 'Peso scritto da te: si parte da qui.', aggiornatoIl: chiaveGiorno(new Date(adesso)) },
  };
  return c;
}

export function saltaEsercizio(c) {
  if (c.fase === 'fine') return c;
  return prossimo(c);
}

// Dopo un ricaricamento: una serie interrotta (conto o serie) non si conta; si torna all'attesa giusta.
// La domanda (giudizio) resta solo se le ripetizioni in attesa sono un numero vero.
export function riprendi(c, adesso) {
  const valida = Number.isFinite(c.inAttesa?.reps);
  if (c.fase === 'conto' || c.fase === 'serie' || (c.fase === 'giudizio' && !valida)) {
    c.inAttesa = null;
    if ((corrente(c)?.serie || []).length === 0) {
      c.fase = 'prepara';
      c.recupero = null;
    } else {
      c.fase = 'recupero';
      c.recupero = nuovoRecupero(0, adesso);
    }
  }
  return c;
}

// Un esercizio in prova non ha un numero fisso di serie: valgono quelle fatte, ma almeno una (saltato conta 1).
export function seriePreviste(c) {
  return c.esercizi.reduce((t, x) => t + (x.prova ? Math.max(1, x.serie.length) : intero(x.slot?.serie)), 0);
}

export function serieFatte(c) {
  return c.esercizi.reduce((t, x) => t + x.serie.length, 0);
}

function slotDelPiano(piano, chiave) {
  for (const s of piano?.sedute || []) {
    const slot = (s.slot || []).find((x) => x.chiave === chiave);
    if (slot) return slot;
  }
  return null;
}

const aCorpoLibero = (es) => !['kg', 'elastico', 'tenuta'].includes(es?.carico?.tipo);
export const testoProssima = (es, valore, reps) => {
  if (eTenuta(es)) return descriviCarico(es, valore);
  if (aCorpoLibero(es)) return `${reps} ${reps === 1 ? 'ripetizione' : 'ripetizioni'}`;
  return `${descriviCarico(es, valore)} × ${reps}`;
};

// Prova interrotta (non fissata): vale l'ultimo esercizio provato davvero, non una variante proposta e mai fatta.
const provaInterrotta = (x) => x.prova && !x.fissato;
const idFinale = (x) => (provaInterrotta(x) && typeof x.provatoId === 'string' ? x.provatoId : x.esercizioId);

// Carico per la volta dopo di un esercizio fatto: { esercizioId, valore, reps, motivo }, o null se non è nel catalogo.
function caricoDopo(x, stato, ctx) {
  const { catalogo, conScena } = ctx;
  const { profilo } = stato;
  const es = trovaEsercizio(idFinale(x), catalogo || []);
  if (!es) return null;
  if (x.prova) {
    if (x.fissato) return { esercizioId: es.id, valore: x.valore, reps: x.slot.repMin, motivo: 'Trovato con le serie di prova: si parte da qui.' };
    const ultima = x.serie[x.serie.length - 1];
    const interrotta = !eTenuta(es) && ultima.reps < x.reps;
    if (ultima.giudizio === 'troppo' || interrotta) {
      const giu = gradino(es, profilo, ultima.valore, -1) ?? valoreValido(es, profilo, ultima.valore);
      return { esercizioId: es.id, valore: giu, reps: x.slot.repMin, motivo: 'Prova interrotta dopo una serie troppo dura: si riparte un gradino sotto.' };
    }
    return { esercizioId: es.id, valore: valoreValido(es, profilo, ultima.valore), reps: x.slot.repMin, motivo: 'Prova interrotta: si riparte dall\'ultima serie fatta.' };
  }
  const r = proponi(es, x.slot, { valore: x.valore, reps: x.reps }, x.serie,
    { profilo, catalogo, ammesso: ammessoDa(catalogo, profilo, conScena) });
  return { esercizioId: r.esercizioId, valore: r.valore, reps: r.reps, motivo: r.motivo };
}

export function chiudiSeduta(c, stato, ctx) {
  const { catalogo, adesso } = ctx;
  const fatti = c.esercizi.filter((x) => x.serie.length > 0);
  const previste = seriePreviste(c);
  const fatte = serieFatte(c);
  const voce = {
    id: `s${adesso.getTime()}`,
    sedutaId: c.sedutaId,
    inizio: c.inizio,
    fine: adesso.toISOString(),
    previste,
    fatte,
    completata: previste > 0 && fatte >= 0.7 * previste,
    esercizi: fatti.map((x) => ({
      esercizioId: idFinale(x),
      ritmo: x.ritmo,
      prova: x.prova,
      serie: x.serie.map((s) => ({ ...s })),
    })),
  };
  const carichi = { ...(stato.carichi || {}) };
  const sostituzioni = {};
  const prossime = [];
  const giorno = chiaveGiorno(adesso);
  for (const x of fatti) {
    const dopo = caricoDopo(x, stato, ctx);
    if (!dopo) continue;
    carichi[dopo.esercizioId] = { valore: dopo.valore, reps: dopo.reps, fissato: true, motivo: dopo.motivo, aggiornatoIl: giorno };
    const slot = slotDelPiano(stato.piano, x.slotChiave);
    if (slot && esercizioDelloSlot(stato.piano, slot) !== dopo.esercizioId) sostituzioni[x.slotChiave] = dopo.esercizioId;
    const es = trovaEsercizio(dopo.esercizioId, catalogo || []);
    prossime.push({ esercizioId: dopo.esercizioId, testo: testoProssima(es, dopo.valore, dopo.reps) });
  }
  return { voce, carichi, sostituzioni, migliorata: cosaMigliorata(stato.storico || [], voce, catalogo), prossime };
}

// ----- «una cosa migliorata» -----

const tempoDi = (v) => {
  const t = new Date(v?.fine ?? v?.inizio).getTime();
  return Number.isNaN(t) ? -Infinity : t;
};

// Serie dell'esercizio nella voce più recente dello storico che lo contiene (con almeno una serie), o null.
function ultimaVolta(storico, id) {
  let migliore = null;
  let tempo = -Infinity;
  for (const v of storico || []) {
    const serie = (v.esercizi || []).filter((e) => e.esercizioId === id).flatMap((e) => e.serie || []);
    if (!serie.length) continue;
    const t = tempoDi(v);
    if (t >= tempo) { tempo = t; migliore = serie; }
  }
  return migliore;
}

// Posizione di un valore: chili o secondi, ordine dei colori per gli elastici, 0 a corpo libero.
const rango = (v) => (typeof v === 'string' ? COLORI_ELASTICO.indexOf(v) : numero(v) ?? 0);
const kgMassimo = (serie) => Math.max(0, ...serie.map((s) => numero(s.kg) ?? 0));
// Serie migliore: valore più alto, a parità più ripetizioni.
function serieMigliore(serie) {
  return serie.reduce((m, s) => (!m || rango(s.valore) > rango(m.valore)
    || (rango(s.valore) === rango(m.valore) && intero(s.reps) > intero(m.reps)) ? s : m), null);
}

export function cosaMigliorata(storicoPrima, voce, catalogo) {
  const esercizi = (voce?.esercizi || []).filter((e) => (e.serie || []).length > 0);
  const dati = esercizi.map((e) => {
    const es = trovaEsercizio(e.esercizioId, catalogo || []);
    return { e, es, nome: es?.nome ?? e.esercizioId, prima: ultimaVolta(storicoPrima, e.esercizioId) };
  });
  const carico = (es, k) => (es ? descriviCarico(es, k) : `${formatoKg(k)} kg`);

  for (const { e, es, nome, prima } of dati) {
    if (!prima) continue;
    const oggi = kgMassimo(e.serie);
    if (oggi > 0 && oggi > kgMassimo(prima)) return `${nome}: ${carico(es, oggi)}, più dell'ultima volta.`;
  }
  for (const { e, nome, prima } of dati) {
    if (!prima) continue;
    const oggi = serieMigliore(e.serie);
    const allora = serieMigliore(prima);
    if (rango(oggi.valore) === rango(allora.valore) && intero(oggi.reps) > intero(allora.reps)) {
      return `${nome}: ${intero(oggi.reps)} ripetizioni, ${intero(oggi.reps) - intero(allora.reps)} in più dell'ultima volta.`;
    }
  }
  for (const { e, es, nome, prima } of dati) {
    const tipo = es?.carico?.tipo ?? (typeof e.serie[0].valore === 'string' ? 'elastico' : null);
    if (prima && (tipo === 'elastico' || tipo === 'tenuta')
      && rango(serieMigliore(e.serie).valore) > rango(serieMigliore(prima).valore)) {
      return `${nome}: un gradino in più dell'ultima volta.`;
    }
    // Variante più difficile di un esercizio già fatto, al suo primo giro.
    if (!prima && (catalogo || []).some((y) => y.piu_difficile === e.esercizioId && ultimaVolta(storicoPrima, y.id))) {
      return `${nome}: un gradino in più dell'ultima volta.`;
    }
  }
  if (esercizi.length && esercizi.every((e) => e.prova)) {
    const k = esercizi.length;
    return `Hai trovato il peso di partenza per ${k} ${k === 1 ? 'esercizio' : 'esercizi'}.`;
  }
  let precedente = null;
  for (const v of storicoPrima || []) if (!precedente || tempoDi(v) >= tempoDi(precedente)) precedente = v;
  if (precedente) {
    const contaSerie = (v) => numero(v.fatte) ?? (v.esercizi || []).reduce((t, e) => t + (e.serie || []).length, 0);
    const oggi = contaSerie(voce);
    const allora = contaSerie(precedente);
    if (oggi > allora) return `Oggi hai fatto ${oggi} serie, ${oggi - allora} in più dell'ultima volta.`;
  }
  return 'Un altro allenamento fatto: è la costanza che conta.';
}
