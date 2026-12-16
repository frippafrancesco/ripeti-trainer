// Guida dell'allenamento: tutto ciò che la schermata dell'allenamento decide senza DOM.
// Ripetizioni contate a un istante della serie, momenti della voce, testi di preparazione, recupero e riepilogo,
// chiusura della seduta nello stato. Modulo puro: il tempo arriva sempre come parametro (secondi o millisecondi).
import { ciclo, durataSerie, ritmoPer, testoRitmo } from './ritmo.js';
import { CONTO, fineSerie, giudica, riprendi, serieFatte } from './seduta.js';
import { descriviCarico } from './progressione.js';
import { trovaEsercizio } from './catalogo.js';
import { rimanenti } from './timer.js';
import { durata, kg } from './formato.js';
import { fasiDi } from './scene/registro.js';

// Le frasi brevi cadono nel respiro dopo un numero, non sopra il numero.
export const RITARDO_FRASE = 0.9;
export const META = ['meta_a', 'meta_b'];
export const RECUPERO = ['rec_a', 'rec_b', 'rec_c'];
const NUMERI_A_VOCE = 20;
const EPS = 1e-6;

const eTenuta = (ritmo) => ritmo && ritmo.tenuta != null;
const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const secondi = (n) => `${kg(n)} ${n === 1 ? 'secondo' : 'secondi'}`;
const passato = (prima, ora) => (x) => prima < x && ora >= x;

// Ritmo della serie di oggi. Le tenute durano i secondi del carico (che cresce con la progressione).
export function ritmoDellaSerie(es, x) {
  if (eTenuta(es.ritmo)) {
    const v = typeof x.valore === 'number' && x.valore > 0 ? x.valore : es.ritmo.tenuta;
    return { tenuta: v };
  }
  return ritmoPer(es, x.ritmo === 'controllo' ? 'controllo' : 'impara');
}

function misure(ritmo, reps, perLato) {
  const c = ciclo(ritmo);
  const n = eTenuta(ritmo) ? 1 : Math.max(1, Math.round(reps) || 1);
  const durLato = n * c;
  return { c, n, durLato, dur: durataSerie(ritmo, n, perLato) };
}

// Dove si è al secondo t della serie: lato (1 o 2), ripetizioni finite nel lato, tempo nel lato,
// secondi che restano nel lato, serie finita. Con «per lato» a metà durata il conto riparte da 0.
// Le ripetizioni contate se ci si ferma adesso sono quelle del lato in corso.
export function statoSerie(ritmo, reps, perLato, t) {
  const { c, n, durLato, dur } = misure(ritmo, reps, perLato);
  const tt = Math.min(dur, Math.max(0, Number(t) || 0));
  const lato = perLato && tt >= durLato ? 2 : 1;
  const tLato = tt - (lato - 1) * durLato;
  const fatte = Math.min(n, Math.floor(tLato / c + EPS));
  const resto = Math.max(0, Math.ceil(durLato - tLato - EPS));
  return { lato, fatte, finita: Number(t) >= dur, tLato, resto };
}

// Momenti della voce nella serie, in ordine: «Via!» all'inizio, il numero a fine ripetizione (fino a venti),
// «metà serie» e «ancora una» nel respiro dopo il numero, «Cambia lato» a metà durata (con «per lato» è lui la metà).
function momentiSerie(ritmo, reps, perLato, indice) {
  const { c, n, durLato } = misure(ritmo, reps, perLato);
  const m = [[0, 'via']];
  const tenuta = eTenuta(ritmo);
  for (let lato = 0; lato < (perLato ? 2 : 1); lato++) {
    const base = lato * durLato;
    if (!tenuta) {
      for (let k = 1; k <= n; k++) if (k <= NUMERI_A_VOCE) m.push([base + k * c, `n${k}`]);
      const meta = Math.floor(n / 2);
      if (!perLato && meta >= 1 && meta !== n - 1) m.push([base + meta * c + RITARDO_FRASE, META[(indice || 0) % META.length]]);
      if (n - 1 >= 1) m.push([base + (n - 1) * c + RITARDO_FRASE, 'ancora']);
    }
    if (perLato && lato === 0) m.push([durLato + (tenuta ? 0 : RITARDO_FRASE), 'cambia_lato']);
  }
  return m.sort((a, b) => a[0] - b[0]);
}

// Frasi da dire tra il secondo `prima` (escluso) e `ora` (compreso). Per «Via!» si parte da prima < 0.
export function eventiSerie(ritmo, reps, perLato, prima, ora, indice = 0) {
  const p = passato(prima, ora);
  return momentiSerie(ritmo, reps, perLato, indice).filter(([x]) => p(x)).map(([, k]) => k);
}

// Conto alla rovescia: «Tre» subito, «Due» dopo un secondo, «Uno» dopo due.
export function eventiConto(prima, ora) {
  const p = passato(prima, ora);
  const fuori = [];
  for (let n = CONTO; n >= 1; n--) if (p(CONTO - n)) fuori.push(`n${n}`);
  return fuori;
}

export function vistaConto(t) {
  const resto = Math.max(0, CONTO - (Number(t) || 0));
  const numero = Math.max(1, Math.ceil(resto));
  return { numero, conta: numero === 1 ? '1 secondo' : `${numero} secondi`, barra: Math.min(1, Math.max(0, (Number(t) || 0) / CONTO)) };
}

// Recupero dall'orario di fine (regge lo schermo spento): conto alla rovescia, poi da quanto si recupera.
export function vistaRecupero(recupero, totale, adesso) {
  const fine = recupero && typeof recupero.fineAlle === 'number' ? recupero.fineAlle : adesso;
  const resto = rimanenti({ fineAlle: fine }, adesso);
  if (resto > 0) {
    return {
      finito: false, numero: resto, conta: resto === 1 ? '1 secondo' : `${resto} secondi`, fase: 'Recupero',
      barra: totale > 0 ? Math.min(1, (fine - adesso) / 1000 / totale) : 0,
    };
  }
  const da = Math.max(0, Math.floor((adesso - fine) / 1000));
  return { finito: true, numero: da, conta: `Recuperi da ${durata(da)}`, fase: 'Quando sei pronto', barra: 0 };
}

// Voce di «Prepara l'attrezzo»: la frase dell'esercizio se c'è, altrimenti quella generica; poi la serie di prova.
export function frasiPrepara(x, frasi) {
  const propria = `prep_${x.esercizioId}`;
  return [Object.prototype.hasOwnProperty.call(frasi, propria) ? propria : 'prep_generico', ...(x.prova ? ['prova_serie'] : [])];
}

export function fraseRecupero(c) {
  const n = serieFatte(c);
  return RECUPERO[(((n - 1) % RECUPERO.length) + RECUPERO.length) % RECUPERO.length];
}

const secondiDi = (x, es) => (typeof x.valore === 'number' ? x.valore : es.ripetizioni?.secondi ?? es.ritmo?.tenuta);

// Righe di «Prepara l'attrezzo»: carico di oggi, serie (o serie di prova), ritmo.
export function righePrepara(x, es) {
  const lato = es.per_lato ? ' per lato' : '';
  const tenuta = eTenuta(es.ritmo) || es.carico?.tipo === 'tenuta';
  let serie;
  if (x.prova) serie = tenuta ? `Serie di prova: ${secondi(secondiDi(x, es))}${lato}` : `Serie di prova: ${x.reps} ripetizioni leggere${lato}`;
  else serie = `${x.slot.serie} serie da ${tenuta ? secondi(secondiDi(x, es)) : x.reps}${lato}`;
  return [maiuscola(descriviCarico(es, x.valore)), serie, testoRitmo(ritmoDellaSerie(es, x), fasiDi(es))];
}

export function testoSerie(x) {
  if (x.prova) return 'Serie di prova';
  const n = x.slot.serie;
  return `Serie ${Math.min(x.serie.length + 1, n)} di ${n}`;
}

export function testoProssima(x, es) {
  const carico = descriviCarico(es, x.valore);
  if (x.prova) return `Prossima serie di prova: ${carico}.`;
  return `Prossima: serie ${x.serie.length + 1} di ${x.slot.serie}, ${carico}.`;
}

// «Mi fermo qui»: con ripetizioni contate si chiede il giudizio; con zero la serie non si registra
// e si torna all'attesa dello stesso esercizio (la stessa regola di una serie interrotta da un ricaricamento).
export function fermaSerie(c, reps, adesso) {
  if (c.fase !== 'conto' && c.fase !== 'serie') return c;
  const n = Math.max(0, Math.floor(Number(reps) || 0));
  if (c.fase === 'serie' && n > 0) return fineSerie(c, n);
  return riprendi(c, adesso);
}

export function esitoTermina(c) {
  return serieFatte(c) > 0 ? 'riepilogo' : 'scarta';
}

// Dopo un cambio di fase i pulsanti di comando ignorano i tocchi per un attimo: un doppio tocco
// non deve finire sul pulsante che compare al posto del primo.
export const ATTESA_TOCCO = 600;
export function toccoValido(adesso, toccoDa) {
  return !(adesso < (Number(toccoDa) || 0));
}

// «Termina» sulla domanda: la serie appena fatta non si perde, vale «giusto»
// (se era interrotta conta comunque come troppo dura, come ogni serie interrotta).
export function registraInAttesa(c, ctx) {
  if (c.fase !== 'giudizio' || !c.inAttesa) return c;
  return giudica(c, 'giusto', ctx);
}

// Il risultato di chiudiSeduta entra nello stato tutto insieme (poi un solo salvataggio).
export function applicaChiusura(stato, r) {
  if (!Array.isArray(stato.storico)) stato.storico = [];
  stato.storico.push(r.voce);
  stato.carichi = r.carichi;
  if (stato.piano && typeof stato.piano === 'object') {
    stato.piano.sostituzioni = { ...(stato.piano.sostituzioni || {}), ...(r.sostituzioni || {}) };
  }
  stato.inCorso = null;
  return stato;
}

export function tempoSeduta(sec) {
  const s = Math.floor(Math.max(0, Number(sec) || 0));
  if (s < 3600) return durata(s);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Testi del riepilogo dal risultato di chiudiSeduta.
export function riepilogo(r, catalogo) {
  const v = r.voce;
  const nome = (id) => trovaEsercizio(id, catalogo || [])?.nome ?? id;
  return {
    titolo: v.completata ? 'Fatto.' : 'Per oggi basta.',
    voce: v.completata ? 'fine_ok' : 'fine_parziale',
    frase: r.migliorata,
    tempo: tempoSeduta((new Date(v.fine).getTime() - new Date(v.inizio).getTime()) / 1000),
    serie: `${v.fatte} di ${v.previste}`,
    prossime: (r.prossime || []).map((p) => `${nome(p.esercizioId)}: ${p.testo}`),
    voceId: v.id,
  };
}

// Il riepilogo ripristinato da history.state vale solo se quella seduta è ancora nello storico
// (dopo «Cancella tutto» o un'importazione non deve riapparire).
export function riepilogoAncoraValido(v, storico) {
  return !!v && typeof v.titolo === 'string' && typeof v.frase === 'string'
    && typeof v.tempo === 'string' && typeof v.serie === 'string' && Array.isArray(v.prossime)
    && typeof v.voceId === 'string' && Array.isArray(storico) && storico.some((x) => x && x.id === v.voceId);
}
