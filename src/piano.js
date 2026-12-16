// Generatore della scheda di allenamento. Modulo puro: niente DOM, niente date nascoste.
// Catalogo ed elenco degli esercizi con scena arrivano sempre come parametri (mai importati da qui).
import { SCHEMI_SCHEDA, LIVELLI } from './catalogo.js';
import { attrezziDisponibili, focusDi } from './profilo.js';
import { ritmoPer, ciclo } from './ritmo.js';
import { secondiStimati } from './calendario.js';
import { chiaveGiorno } from './formato.js';

// Ripetizioni e recupero (secondi) per obiettivo, per gli esercizi con carico in kg o con l'elastico.
// multi = multiarticolari, iso = tutti gli altri (isolamenti e tenute).
export const PARAMETRI = {
  forza: { repMin: 8, repMax: 12, recupero: { multi: 120, iso: 90 } },
  'stare-meglio': { repMin: 8, repMax: 12, recupero: { multi: 90, iso: 60 } },
  tonificare: { repMin: 10, repMax: 15, recupero: { multi: 75, iso: 60 } },
  dimagrire: { repMin: 10, repMax: 15, recupero: { multi: 60, iso: 45 } },
};

// Serie per livello; le tenute contano come iso.
export const SERIE = {
  principiante: { multi: 3, iso: 2 },
  intermedio: { multi: 3, iso: 3 },
  esperto: { multi: 4, iso: 3 },
};

const ALTO_BASSO = ['alto-a', 'basso-a', 'alto-b', 'basso-b'];
const SPINTA_TIRATA_GAMBE = ['spinta', 'tirata', 'gambe'];
export const SUDDIVISIONI = {
  principiante: { 2: ['corpo-a', 'corpo-b'], 3: ['corpo-a', 'corpo-b', 'corpo-c'] },
  intermedio: { 2: ALTO_BASSO, 3: ALTO_BASSO, 4: ALTO_BASSO, 5: ALTO_BASSO },
  esperto: { 2: SPINTA_TIRATA_GAMBE, 3: SPINTA_TIRATA_GAMBE, 4: SPINTA_TIRATA_GAMBE, 5: ['spinta', 'tirata', 'gambe', 'alto', 'basso'] },
};

// Focus «gambe e glutei» (intermedio ed esperto): tre sedute di gambe su quattro, e la parte alta senza spinte
// orizzontali (petto). Con 5 giorni «Schiena, spalle e braccia» torna due volte: le sedute hanno lettere e chiavi
// diverse (B e E), e la seconda prende esercizi non ancora usati nel piano quando ci sono.
const GLUTEI = {
  2: ['basso-a', 'corpo-glutei'],
  3: ['basso-a', 'alto-tono', 'basso-b'],
  4: ['basso-a', 'alto-tono', 'basso-b', 'corpo-glutei'],
  5: ['basso-a', 'alto-tono', 'basso-b', 'corpo-glutei', 'alto-tono'],
};
export const SUDDIVISIONI_GLUTEI = {
  principiante: SUDDIVISIONI.principiante,
  intermedio: GLUTEI,
  esperto: GLUTEI,
};

export const NOMI_SEDUTA = {
  'corpo-a': 'Corpo intero A',
  'corpo-b': 'Corpo intero B',
  'corpo-c': 'Corpo intero C',
  'alto-a': 'Parte alta A',
  'basso-a': 'Parte bassa A',
  'alto-b': 'Parte alta B',
  'basso-b': 'Parte bassa B',
  spinta: 'Spinta',
  tirata: 'Tirata',
  gambe: 'Gambe',
  alto: 'Parte alta',
  basso: 'Parte bassa',
  'alto-tono': 'Schiena, spalle e braccia',
  'corpo-glutei': 'Corpo intero, glutei in più',
};

// Per ogni tipo di seduta: 7 schemi in ordine (prima i multiarticolari, poi gli isolamenti, core in fondo).
// Con meno tempo si tengono i primi N. Tabelle di Ripeti con gli schemi del catalogo nuovo
// (glutei e anca sono uniti in gambe-anca, addome è core).
export const SLOT_SEDUTE = {
  'corpo-a': ['gambe-squat', 'spinta-orizzontale', 'tirata-orizzontale', 'gambe-anca', 'spalle-isolamento', 'braccia-tricipiti', 'core'],
  'corpo-b': ['gambe-anca', 'spinta-verticale', 'tirata-verticale', 'gambe-affondo', 'braccia-bicipiti', 'polpacci', 'core'],
  'corpo-c': ['gambe-squat', 'spinta-orizzontale', 'tirata-verticale', 'gambe-anca', 'braccia-tricipiti', 'braccia-bicipiti', 'core'],
  'alto-a': ['spinta-orizzontale', 'tirata-orizzontale', 'spinta-verticale', 'tirata-verticale', 'spalle-isolamento', 'braccia-bicipiti', 'braccia-tricipiti'],
  'basso-a': ['gambe-squat', 'gambe-anca', 'gambe-affondo', 'gambe-anca', 'polpacci', 'gambe-squat', 'core'],
  'alto-b': ['tirata-orizzontale', 'spinta-verticale', 'tirata-verticale', 'spinta-orizzontale', 'braccia-bicipiti', 'braccia-tricipiti', 'core'],
  'basso-b': ['gambe-anca', 'gambe-squat', 'gambe-anca', 'gambe-affondo', 'polpacci', 'gambe-anca', 'core'],
  spinta: ['spinta-orizzontale', 'spinta-verticale', 'spinta-orizzontale', 'braccia-tricipiti', 'spalle-isolamento', 'braccia-tricipiti', 'core'],
  tirata: ['tirata-verticale', 'tirata-orizzontale', 'tirata-verticale', 'braccia-bicipiti', 'tirata-orizzontale', 'braccia-bicipiti', 'core'],
  gambe: ['gambe-squat', 'gambe-anca', 'gambe-affondo', 'polpacci', 'gambe-anca', 'gambe-squat', 'core'],
  alto: ['spinta-orizzontale', 'tirata-verticale', 'spinta-verticale', 'tirata-orizzontale', 'spalle-isolamento', 'braccia-bicipiti', 'braccia-tricipiti'],
  basso: ['gambe-squat', 'gambe-anca', 'gambe-anca', 'gambe-affondo', 'polpacci', 'gambe-anca', 'core'],
  'alto-tono': ['tirata-verticale', 'tirata-orizzontale', 'spinta-verticale', 'spalle-isolamento', 'braccia-tricipiti', 'braccia-bicipiti', 'core'],
  'corpo-glutei': ['gambe-affondo', 'tirata-verticale', 'gambe-anca', 'spinta-verticale', 'gambe-anca', 'tirata-orizzontale', 'core'],
};

// Schemi di un tipo di seduta per il focus. Con «gambe e glutei» le sedute a corpo intero di chi comincia restano
// quelle, ma il primo slot di braccia o spalle diventa un esercizio per glutei e anca.
export function slotDelTipo(tipo, focus) {
  const tabella = SLOT_SEDUTE[tipo];
  if (focus !== 'gambe-glutei' || !tipo.startsWith('corpo-') || tipo === 'corpo-glutei') return tabella;
  const i = tabella.findIndex((s) => s.startsWith('braccia-') || s === 'spalle-isolamento');
  return i < 0 ? tabella : tabella.map((s, k) => (k === i ? 'gambe-anca' : s));
}

export const SLOT_PER_MINUTI = { 30: 4, 45: 5, 60: 7 };

// Schemi usati per riempire gli slot che non si possono coprire (attrezzi, zone o esercizi senza scena).
export const RISERVA = ['core', 'gambe-anca', 'polpacci', 'gambe-affondo', 'gambe-squat', 'tirata-orizzontale', 'tirata-verticale', 'spinta-orizzontale', 'spinta-verticale'];
// Con il focus «gambe e glutei» la spinta orizzontale (petto) è l'ultima riserva: entra solo se nient'altro va bene.
const RISERVA_GLUTEI = [...RISERVA.filter((s) => s !== 'spinta-orizzontale'), 'spinta-orizzontale'];

const LETTERE = ['A', 'B', 'C', 'D', 'E'];
const AVVISO_VUOTA = 'Per ora nessun esercizio disegnato va bene per le tue risposte. Prova a cambiare attrezzi o dolori nelle domande.';
const AVVISO_POCHI = 'Per ora gli esercizi disegnati adatti a te sono pochi, quindi le sedute sono corte. Ne arriveranno altri.';
const AVVISO_TIRATA = 'A casa, per gli esercizi di tirata (la schiena) servono un elastico, dei manubri o una sbarra. Con il solo corpo libero la scheda non li ha.';

const multi = (e) => e.tipo === 'multiarticolare';
const livelloN = (l) => LIVELLI.indexOf(l);
const perId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// Ha una scena, è uno schema da scheda, non supera il livello, usa solo attrezzi disponibili,
// non carica nessuna delle zone dichiarate.
export function esercizioAmmesso(esercizio, profilo, conScena) {
  const att = attrezziDisponibili(profilo);
  const zone = profilo.zone || [];
  const livello = livelloN(esercizio.livello);
  return conScena.has(esercizio.id)
    && SCHEMI_SCHEDA.includes(esercizio.schema)
    && livello >= 0 && livello <= livelloN(profilo.livello)
    && esercizio.attrezzi.every((a) => att.includes(a))
    && !esercizio.zone.some((z) => zone.includes(z));
}

export function esercizioDelloSlot(piano, slot) {
  return piano?.sostituzioni?.[slot.chiave] ?? slot.esercizioId;
}

// Preferenza per obiettivo: forza → prima il carico in kg; dimagrire → prima i multiarticolari.
const PREFERENZA = {
  forza: (e) => e.carico.tipo === 'kg',
  dimagrire: multi,
};

// Sceglie un esercizio dello schema: candidati ammessi non ancora usati nella seduta; si preferiscono quelli
// non usati nel piano, poi quelli che l'obiettivo predilige; ordine per livello (decrescente, crescente per
// stare-meglio), poi id; si prende l'indice `seme % n`. Nessuna ricaduta su altri schemi.
function scegli(schema, seme, ammessi, usatiPiano, usatiSeduta, obiettivo) {
  let pool = ammessi.filter((e) => e.schema === schema && !usatiSeduta.has(e.id));
  if (!pool.length) return null;
  const nuovi = pool.filter((e) => !usatiPiano.has(e.id));
  if (nuovi.length) pool = nuovi;
  const preferito = PREFERENZA[obiettivo];
  if (preferito && pool.some(preferito)) pool = pool.filter(preferito);
  const verso = obiettivo === 'stare-meglio' ? 1 : -1;
  pool = [...pool].sort((a, b) => verso * (livelloN(a.livello) - livelloN(b.livello)) || perId(a, b));
  return pool[seme % pool.length];
}

// Parametri di uno slot per un esercizio: ripetizioni, recupero, serie e secondi per ripetizione.
function parametriSlot(e, profilo) {
  const par = PARAMETRI[profilo.obiettivo] ?? PARAMETRI.tonificare;
  const lati = e.per_lato ? 2 : 1;
  const tipo = multi(e) ? 'multi' : 'iso';
  let repMin;
  let repMax;
  let secondiRip;
  if (e.carico.tipo === 'tenuta') {
    repMin = 1;
    repMax = 1;
    secondiRip = e.ripetizioni.secondi * lati;
  } else {
    if (e.carico.tipo === 'corpo') ({ min: repMin, max: repMax } = e.ripetizioni);
    else ({ repMin, repMax } = par);
    secondiRip = ciclo(ritmoPer(e, 'impara')) * lati;
  }
  const serie = (SERIE[profilo.livello] ?? SERIE.principiante)[tipo];
  return { serie, repMin, repMax, recupero: par.recupero[tipo], secondiRip };
}

// Fa stare la seduta nel tempo scelto (con 2 minuti di margine, così la stima arrotondata ai 5 non lo supera).
// Troppo lunga: serie sopra 3 → 3, complementari a 2, poi via i complementari (minimo 3 esercizi), poi 2 serie.
// Troppo corta (sotto l'85%): una serie in più, prima ai multiarticolari, fino al limite del livello
// (per chi comincia) o a una sopra.
function adattaAlTempo(slot, minuti, livello) {
  const budget = minuti * 60;
  const tetto = budget + 120;
  const stima = () => secondiStimati(slot);
  const togliSerie = (filtro, minimo) => {
    while (stima() > tetto) {
      const candidati = slot.filter((s) => filtro(s) && s.serie > minimo);
      if (!candidati.length) return;
      const max = Math.max(...candidati.map((s) => s.serie));
      { const pari = candidati.filter((s) => s.serie === max); pari[pari.length - 1].serie -= 1; }
    }
  };
  togliSerie((s) => !s.multi, 3);
  togliSerie((s) => s.multi, 3);
  togliSerie((s) => !s.multi, 2);
  while (stima() > tetto && slot.length > 3) {
    const iso = slot.map((s, k) => (s.multi ? -1 : k)).filter((k) => k >= 0);
    slot.splice(iso.length ? iso[iso.length - 1] : slot.length - 1, 1);
  }
  togliSerie((s) => s.multi, 2);

  const base = SERIE[livello] ?? SERIE.principiante;
  const limite = (s) => (s.multi ? base.multi : base.iso) + (livello === 'principiante' ? 0 : 1);
  while (stima() < budget * 0.85) {
    const candidati = slot.filter((s) => s.serie < limite(s));
    if (!candidati.length) return;
    const min = Math.min(...candidati.map((s) => s.serie));
    const scelto = candidati.find((s) => s.multi && s.serie === min) ?? candidati.find((s) => s.serie === min);
    scelto.serie += 1;
    if (stima() > tetto) { scelto.serie -= 1; return; }
  }
}

export function generaPiano(profilo, oggi, catalogo, conScena) {
  const livello = LIVELLI.includes(profilo.livello) ? profilo.livello : 'principiante';
  const focus = focusDi(profilo);
  const tabellaGiorni = (focus === 'gambe-glutei' ? SUDDIVISIONI_GLUTEI : SUDDIVISIONI)[livello];
  const riserva = focus === 'gambe-glutei' ? RISERVA_GLUTEI : RISERVA;
  const giorni = Math.max(2, Math.min(5, profilo.giorniSettimana ?? 2));
  const tipi = tabellaGiorni[giorni] ?? tabellaGiorni[Math.max(...Object.keys(tabellaGiorni).map(Number))];
  const minuti = SLOT_PER_MINUTI[profilo.minuti] ? profilo.minuti : 45;
  const nSlot = SLOT_PER_MINUTI[minuti];
  const ammessi = catalogo.filter((e) => esercizioAmmesso(e, profilo, conScena));
  const usatiPiano = new Set();
  const sedute = [];
  // «Pochi»: una seduta con 1-3 esercizi trovati tra quelli con scena, contati prima di adattarla al tempo
  // (così una seduta accorciata dal tempo non passa per scarsità di esercizi).
  let pochi = false;

  tipi.forEach((tipo, i) => {
    const tabella = slotDelTipo(tipo, focus);
    const voci = tabella.slice(0, nSlot);
    const usatiSeduta = new Set();
    const slot = [];
    const aggiungi = (e) => {
      usatiPiano.add(e.id);
      usatiSeduta.add(e.id);
      slot.push({ schema: e.schema, esercizioId: e.id, ...parametriSlot(e, profilo), multi: multi(e) });
    };
    voci.forEach((schema, idx) => {
      const e = scegli(schema, idx + i, ammessi, usatiPiano, usatiSeduta, profilo.obiettivo);
      if (e) aggiungi(e);
    });
    // Slot rimasti vuoti: si riempiono con schemi di riserva, prima quelli della seduta tagliati per la durata;
    // un solo esercizio per schema.
    for (const schema of [...tabella.slice(nSlot), ...riserva]) {
      if (slot.length >= voci.length) break;
      if (slot.some((s) => s.schema === schema)) continue;
      const e = scegli(schema, slot.length + i, ammessi, usatiPiano, usatiSeduta, profilo.obiettivo);
      if (e) aggiungi(e);
    }
    // Ordine nella seduta: prima i multiarticolari, poi gli isolamenti, in fondo il core (sort stabile).
    // Le chiavi si danno dopo, per posizione: ogni slot ha la sua chiave (A1, A2…) anche con l'ordine nuovo.
    const rango = (s) => (s.schema === 'core' ? 2 : s.multi ? 0 : 1);
    slot.sort((a, b) => rango(a) - rango(b));
    if (slot.length >= 1 && slot.length <= 3) pochi = true;
    adattaAlTempo(slot, minuti, livello);
    for (const s of slot) delete s.multi;
    const id = LETTERE[i];
    sedute.push({
      id,
      tipo,
      nome: NOMI_SEDUTA[tipo],
      slot: slot.map((s, k) => ({ chiave: `${id}${k + 1}`, ...s })),
    });
  });

  const avvisi = [];
  if (sedute.every((s) => s.slot.length === 0)) avvisi.push(AVVISO_VUOTA);
  else if (pochi) avvisi.push(AVVISO_POCHI);
  if (profilo.luogo === 'casa' && !['elastico', 'manubri', 'sbarra-trazioni'].some((a) => (profilo.attrezzi || []).includes(a))) {
    avvisi.push(AVVISO_TIRATA);
  }
  // Sedute molto più corte del tempo scelto: lo si dice, senza gonfiarle.
  const piuLunga = Math.max(0, ...sedute.map((s) => Math.round(secondiStimati(s.slot) / 60 / 5) * 5));
  if (!pochi && piuLunga > 0 && piuLunga < minuti * 0.75) {
    avvisi.push(`Le sedute durano circa ${piuLunga} minuti, meno dei ${minuti} che hai indicato. Il tempo che avanza puoi usarlo per scaldarti con calma e per lo stretching.`);
  }

  return {
    generatoIl: oggi.toISOString(),
    inizio: chiaveGiorno(oggi),
    livello,
    avvisi,
    sostituzioni: {},
    sedute,
  };
}
