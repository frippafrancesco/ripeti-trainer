// Carichi per gradini dell'attrezzo, prima seduta di prova e progressione «facile / giusto / troppo». Modulo puro.
import { CARICO_PER_ATTREZZO, TENUTA, COLORI_ELASTICO, trovaEsercizio, passi } from './catalogo.js';
import { kg } from './formato.js';

const tipoCarico = (esercizio) => esercizio?.carico?.tipo;
const manubriDiCasa = (esercizio, profilo) => tipoCarico(esercizio) === 'kg' && esercizio.carico.attrezzo === 'manubri' && profilo?.luogo === 'casa';

// Scala dei valori possibili per l'esercizio e la persona, dal più leggero al più pesante; null a corpo libero.
export function scalaDi(esercizio, profilo) {
  const tipo = tipoCarico(esercizio);
  if (tipo === 'kg') {
    if (manubriDiCasa(esercizio, profilo)) {
      return [...new Set((profilo.manubriKg || []).filter((k) => typeof k === 'number' && Number.isFinite(k) && k > 0))].sort((a, b) => a - b);
    }
    const t = CARICO_PER_ATTREZZO[esercizio.carico.attrezzo];
    if (!t) return [];
    return t.scala ? [...t.scala] : passi(t.da, t.a, t.passo);
  }
  if (tipo === 'elastico') {
    if (profilo?.luogo === 'casa') return COLORI_ELASTICO.filter((c) => (profilo.elastici || []).includes(c));
    return [...COLORI_ELASTICO];
  }
  if (tipo === 'tenuta') return passi(TENUTA.da, TENUTA.a, TENUTA.passo);
  return null;
}

// Posizione di un valore per confrontarlo con la scala: chili o secondi, oppure l'ordine dei colori.
// Un valore che non si confronta (tipo sbagliato, colore sconosciuto) sta sotto a tutto.
function rango(scala, valore) {
  if (typeof scala[0] === 'string') return typeof valore === 'string' ? COLORI_ELASTICO.indexOf(valore) : -1;
  return typeof valore === 'number' && Number.isFinite(valore) ? valore : -Infinity;
}

// Il valore se è nella scala, altrimenti il più vicino sotto, altrimenti il primo.
export function valoreValido(esercizio, profilo, valore) {
  const scala = scalaDi(esercizio, profilo);
  if (!scala || !scala.length) return null;
  if (scala.includes(valore)) return valore;
  const r = rango(scala, valore);
  const sotto = scala.filter((v) => rango(scala, v) < r);
  return sotto.length ? sotto[sotto.length - 1] : scala[0];
}

export function partenza(esercizio, profilo) {
  const tipo = tipoCarico(esercizio);
  if (tipo === 'kg') {
    const t = CARICO_PER_ATTREZZO[esercizio.carico.attrezzo];
    const prudente = esercizio.carico.partenza ?? t?.partenza[esercizio.tipo === 'multiarticolare' ? 'multi' : 'iso'];
    return valoreValido(esercizio, profilo, prudente);
  }
  if (tipo === 'elastico') return valoreValido(esercizio, profilo, null);
  if (tipo === 'tenuta') return valoreValido(esercizio, profilo, esercizio.carico.partenza ?? esercizio.ripetizioni?.secondi);
  return null;
}

// Si muove di `passi` gradini lungo la scala (verso 1 = più pesante), fermandosi agli estremi; null se non si muove.
export function gradino(esercizio, profilo, valore, verso, passi = 1) {
  const scala = scalaDi(esercizio, profilo);
  if (!scala || !scala.length || !(passi >= 1)) return null;
  const r = rango(scala, valore);
  let i = -1;
  if (verso > 0) i = scala.findIndex((v) => rango(scala, v) > r);
  else for (let j = scala.length - 1; j >= 0 && i < 0; j--) if (rango(scala, scala[j]) < r) i = j;
  if (i < 0) return null;
  i = Math.min(scala.length - 1, Math.max(0, i + (verso > 0 ? 1 : -1) * (passi - 1)));
  return scala[i];
}

export function varianteDi(esercizio, verso, ammesso) {
  const id = verso > 0 ? esercizio?.piu_difficile : esercizio?.piu_facile;
  return typeof id === 'string' && id && typeof ammesso === 'function' && ammesso(id) ? id : null;
}

// Variante ammessa e presente nel catalogo, o null.
function variante(esercizio, verso, ctx) {
  const id = varianteDi(esercizio, verso, ctx.ammesso);
  return id ? trovaEsercizio(id, ctx.catalogo || []) ?? null : null;
}

function passiProva(esercizio, profilo) {
  if (tipoCarico(esercizio) !== 'kg' || manubriDiCasa(esercizio, profilo)) return 1;
  return CARICO_PER_ATTREZZO[esercizio.carico.attrezzo]?.passiProva ?? 1;
}

const versoDi = (giudizio) => (giudizio === 'facile' ? 1 : giudizio === 'troppo' ? -1 : 0);

// Un passo della prima seduta (specifica 4.1): dopo una serie da 8 e il giudizio, il valore della serie dopo o quello fissato.
export function passoProva(esercizio, stato, giudizio, ctx) {
  const { profilo } = ctx;
  const aggiustamenti = Math.max(0, Number(stato?.aggiustamenti) || 0);
  const verso = versoDi(giudizio);
  const fissa = (valore, es = esercizio, agg = aggiustamenti) => ({ valore, aggiustamenti: agg, fissato: true, esercizioId: es.id });
  const ancora = (valore, es = esercizio) => ({ valore, aggiustamenti: aggiustamenti + 1, fissato: false, esercizioId: es.id });

  if (scalaDi(esercizio, profilo) === null) {
    const attuale = stato?.valore ?? null;
    if (verso === 0 || (aggiustamenti >= 2 && verso > 0)) return fissa(attuale);
    const v = variante(esercizio, verso, ctx);
    if (!v) return fissa(attuale);
    return aggiustamenti >= 2 ? fissa(partenza(v, profilo), v) : ancora(partenza(v, profilo), v);
  }

  const attuale = stato?.valore == null ? partenza(esercizio, profilo) : valoreValido(esercizio, profilo, stato.valore);
  if (verso === 0) return fissa(attuale);
  if (aggiustamenti >= 2) {
    return fissa(verso < 0 ? gradino(esercizio, profilo, attuale, -1) ?? attuale : attuale);
  }
  const nuovo = gradino(esercizio, profilo, attuale, verso, passiProva(esercizio, profilo));
  return nuovo === null ? fissa(attuale) : ancora(nuovo);
}

function alMassimo(esercizio, profilo) {
  if (manubriDiCasa(esercizio, profilo)) return 'Usi già il manubrio più pesante che hai: resta così.';
  if (tipoCarico(esercizio) === 'elastico') return 'Usi già l\'elastico più duro che hai: resta così.';
  if (tipoCarico(esercizio) === 'tenuta') return 'Tieni già il tempo più lungo previsto: resta così.';
  return 'Sei già al peso più alto di questo attrezzo: resta così.';
}

// Proposta per la volta dopo (specifica 4.3), dalle serie fatte con `carico`.
// Tenute: solo tutte «facile» fa salire i secondi; «giusto» li lascia uguali.
export function proponi(esercizio, slot, carico, serie, ctx) {
  const { profilo } = ctx;
  const repMin = slot.repMin;
  const repMax = slot.repMax;
  const dentro = (n) => Math.min(repMax, Math.max(repMin, n));
  const previste = Math.max(0, Number(carico?.reps) || 0);
  const scala = scalaDi(esercizio, profilo);
  const valore = scala === null ? null
    : carico?.valore == null ? partenza(esercizio, profilo) : valoreValido(esercizio, profilo, carico.valore);
  const fine = (motivo, v = valore, reps = previste, es = esercizio) => ({ valore: v, reps: dentro(reps), esercizioId: es.id, motivo });
  const cambia = (v, motivo) => fine(motivo, partenza(v, profilo), repMin, v);

  const giudizi = (serie || []).map((s) => {
    const fatte = Math.max(0, Number(s?.reps) || 0);
    if (fatte < previste) return 'troppo';
    return s?.giudizio === 'facile' || s?.giudizio === 'troppo' ? s.giudizio : 'giusto';
  });
  if (!giudizi.length) return fine('Nessuna serie registrata: resta tutto com\'è.');

  const troppo = giudizi.filter((g) => g === 'troppo').length;
  if (troppo >= 2) {
    if (scala === null) {
      const v = variante(esercizio, -1, ctx);
      if (v) return cambia(v, `Due serie troppo dure: si passa a «${v.nome}».`);
    } else {
      const giu = gradino(esercizio, profilo, valore, -1);
      if (giu !== null) return fine(`Due serie troppo dure: ${tipoCarico(esercizio) === 'elastico' ? 'si passa all\'' : 'si scende a '}${descriviCarico(esercizio, giu)}.`, giu);
    }
    if (tipoCarico(esercizio) === 'tenuta') return fine('Due serie troppo dure, ma il tempo è già il più breve: resta così.');
    const reps = Math.max(repMin, previste - 2);
    return fine(`Due serie troppo dure: ${scala === null ? 'stesso esercizio' : 'stesso carico'}, ${dentro(reps)} ripetizioni.`, valore, reps);
  }
  if (troppo === 1) return fine('Una serie troppo dura: la prossima volta resta tutto uguale.');
  // Senza tutte le serie previste non si sale.
  const attese = Number(slot?.serie);
  if (Number.isFinite(attese) && giudizi.length < attese) return fine('Non tutte le serie fatte: la prossima volta resta tutto uguale.');

  const tutteFacili = giudizi.every((g) => g === 'facile');
  if (tipoCarico(esercizio) === 'tenuta' && !tutteFacili) return fine('Tenuta giusta: stessi secondi la prossima volta.');
  if (previste < repMax) {
    const reps = tutteFacili ? Math.min(repMax, previste + 2) : previste + 1;
    return fine(`${tutteFacili ? 'Tutte facili' : 'Fatte tutte'}: la prossima volta ${dentro(reps)} ripetizioni.`, valore, reps);
  }
  if (scala === null) {
    const v = variante(esercizio, 1, ctx);
    if (v) return cambia(v, `Ripetizioni al massimo: si passa a «${v.nome}».`);
    return fine('Sei al massimo delle ripetizioni: resta così.');
  }
  const su = gradino(esercizio, profilo, valore, 1);
  if (su === null) return fine(alMassimo(esercizio, profilo));
  if (tipoCarico(esercizio) === 'tenuta') return fine(`Tutte facili: si sale a ${descriviCarico(esercizio, su)}.`, su, repMin);
  if (tipoCarico(esercizio) === 'elastico') return fine(`Ripetizioni al massimo: si passa all'${descriviCarico(esercizio, su)} e si riparte da ${repMin} ripetizioni.`, su, repMin);
  return fine(`Ripetizioni al massimo: si sale a ${descriviCarico(esercizio, su)} e si riparte da ${repMin} ripetizioni.`, su, repMin);
}

// Vero se il carico dell'esercizio si scrive «per manubrio» (i chili sono quelli di un manubrio solo).
export function perManubrio(esercizio) {
  return tipoCarico(esercizio) === 'kg' && esercizio.carico.attrezzo === 'manubri';
}

// «So già il mio peso»: il peso scritto dalla persona per un esercizio con il carico in chili. Si legge come i pesi
// dei manubri (virgola o punto, «kg» facoltativo) e deve stare tra il primo e l'ultimo gradino dell'attrezzo
// (a casa: tra i manubri che ha). Si arrotonda al gradino più vicino, a metà strada al più leggero, e `nota` lo dice.
// { ok: true, valore, nota } oppure { ok: false, messaggio }.
const elencoKg = (l) => (l.length === 1 ? kg(l[0]) : `${l.slice(0, -1).map(kg).join(', ')} o ${kg(l[l.length - 1])}`);
export function leggiPesoNoto(testo, esercizio, profilo) {
  const scala = tipoCarico(esercizio) === 'kg' ? scalaDi(esercizio, profilo) : null;
  if (!scala || !scala.length) return { ok: false, messaggio: 'Questo esercizio non si fa con un peso in chili.' };
  const min = scala[0];
  const max = scala[scala.length - 1];
  const casa = manubriDiCasa(esercizio, profilo);
  let messaggio;
  if (casa) messaggio = `Scrivi il peso di uno dei tuoi manubri: ${elencoKg(scala)} kg.`;
  else if (perManubrio(esercizio)) messaggio = `Scrivi il peso di un manubrio, tra ${kg(min)} e ${kg(max)} kg.`;
  else {
    const esempio = scala.reduce((m, v) => (Math.abs(v - 30) < Math.abs(m - 30) ? v : m), min);
    messaggio = `Scrivi un peso tra ${kg(min)} e ${kg(max)} kg, per esempio ${kg(esempio)}.`;
  }
  const m = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec(String(testo ?? '').trim());
  if (!m) return { ok: false, messaggio };
  const scritto = Number(m[1].replace(',', '.'));
  if (!(scritto >= min && scritto <= max)) return { ok: false, messaggio };
  const valore = scala.reduce((v, x) => (Math.abs(x - scritto) < Math.abs(v - scritto) - 1e-9 ? x : v), min);
  let nota = null;
  if (Math.abs(valore - scritto) > 1e-9) {
    nota = casa
      ? `Il tuo manubrio più vicino è da ${kg(valore)} kg: uso quello.`
      : `Uso ${descriviCarico(esercizio, valore)}, il peso più vicino per questo attrezzo.`;
  }
  return { ok: true, valore, nota };
}

export function descriviCarico(esercizio, valore) {
  switch (tipoCarico(esercizio)) {
    case 'kg':
      if (typeof valore !== 'number') return 'peso da scegliere';
      return perManubrio(esercizio) ? `${kg(valore)} kg per manubrio` : `${kg(valore)} kg`;
    case 'elastico': return typeof valore === 'string' ? `elastico ${valore}` : 'elastico';
    case 'tenuta': return typeof valore === 'number' ? `${kg(valore)} secondi` : 'tenuta';
    default: return 'a corpo libero';
  }
}
