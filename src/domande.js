// Domande iniziali e di sicurezza: validazione dei passi e costruzione di profilo e sicurezza.
// Modulo puro, senza DOM né date nascoste: la data arriva come parametro.
import { LIVELLI, ZONE, COLORI_ELASTICO, ATTREZZI_CASA } from './catalogo.js';
import { OBIETTIVI, MINUTI, FOCUS, focusDi, giorniPossibili, leggiPeso, aggiungiPeso, serveIlMedico, sicurezzaOk, eData } from './profilo.js';
import { applicaSicurezza } from './accesso.js';

export const DOMANDE_SICUREZZA = ['cuore', 'petto', 'gravidanza', 'medico'];

// I testi delle quattro domande: gli stessi nelle domande iniziali e nelle Impostazioni.
export const TESTI_SICUREZZA = [
  ['cuore', 'Un medico ti ha detto che hai un problema al cuore o di pressione?'],
  ['petto', 'Ti capita di sentire dolore al petto, a riposo o sotto sforzo?'],
  ['gravidanza', 'Sei incinta o hai partorito da poco?'],
  ['medico', 'Un medico ti ha detto di limitare l\'attività fisica?'],
];

export function rispostaVuota() {
  return {
    obiettivo: null, focus: null, livello: null, luogo: null,
    attrezzi: [], manubriKg: [], elastici: [],
    giorniSettimana: null, minuti: null,
    zone: [], zoneScelte: false,
    sic: { maggiorenne: false, cuore: null, petto: null, gravidanza: null, medico: null },
    confermaMedico: false,
    confermatiSu: null, // i «Sì» a cui si riferisce la conferma del medico
  };
}

const siDi = (r) => DOMANDE_SICUREZZA.filter((k) => r.sic[k] === true);
const copre = (confermati, si) => Array.isArray(confermati) && si.every((k) => confermati.includes(k));

// Ripartenza dalle risposte salvate («Rifai le domande»). La casella del medico riparte spuntata
// solo se la conferma era stata data.
export function rispostePartendoDa(profilo, sicurezza) {
  const r = rispostaVuota();
  if (profilo) {
    Object.assign(r, {
      obiettivo: profilo.obiettivo, focus: focusDi(profilo), livello: profilo.livello, luogo: profilo.luogo,
      attrezzi: [...profilo.attrezzi], manubriKg: [...profilo.manubriKg], elastici: [...profilo.elastici],
      giorniSettimana: profilo.giorniSettimana, minuti: profilo.minuti,
      zone: [...profilo.zone], zoneScelte: true,
    });
  }
  if (sicurezza) {
    r.sic = {
      maggiorenne: sicurezza.maggiorenne === true,
      cuore: sicurezza.cuore === true, petto: sicurezza.petto === true,
      gravidanza: sicurezza.gravidanza === true, medico: sicurezza.medico === true,
    };
    r.confermaMedico = eData(sicurezza.confermaMedicoIl);
    r.confermatiSu = r.confermaMedico ? siDi(r) : null;
  }
  return r;
}

// Risposta a una domanda di sicurezza. Un «Sì» in più rispetto a quelli confermati dal medico toglie la
// conferma; togliere un «Sì» non la toglie.
export function rispondi(r, chiave, valore) {
  r.sic[chiave] = valore;
  if (r.confermaMedico && !copre(r.confermatiSu, siDi(r))) { r.confermaMedico = false; r.confermatiSu = null; }
  return r;
}

export function spuntaMedico(r, spuntata) {
  r.confermaMedico = spuntata === true;
  r.confermatiSu = r.confermaMedico ? siDi(r) : null;
  return r;
}

export function passiDa(r) {
  return ['obiettivo', 'focus', 'livello', 'dove', ...(r.luogo === 'casa' ? ['attrezzi'] : []), 'orario', 'zone', 'sicurezza'];
}

export function normalizzaOrario(r) {
  if (!giorniPossibili(r.livello ?? 'principiante').includes(r.giorniSettimana)) r.giorniSettimana = null;
  return r;
}

export function sicurezzaCompleta(r) {
  return DOMANDE_SICUREZZA.every((k) => typeof r.sic[k] === 'boolean');
}

export function serveConfermaMedico(r) {
  return DOMANDE_SICUREZZA.some((k) => r.sic[k] === true);
}

// «Crea la mia scheda»: maggiorenne, tutte le risposte date e, se serve, la casella del medico spuntata.
export function puoiCreare(r) {
  return r.sic.maggiorenne === true && sicurezzaCompleta(r) && (!serveConfermaMedico(r) || r.confermaMedico === true);
}

// «Salva le risposte e torna più tardi»: tutte le risposte date, e la casella del medico ancora da spuntare.
export function puoSalvarePerDopo(r) {
  return r.sic.maggiorenne === true && sicurezzaCompleta(r) && serveConfermaMedico(r) && r.confermaMedico !== true;
}

export function passoValido(id, r) {
  switch (id) {
    case 'obiettivo': return OBIETTIVI.includes(r.obiettivo);
    case 'focus': return FOCUS.includes(r.focus);
    case 'livello': return LIVELLI.includes(r.livello);
    case 'dove': return r.luogo === 'casa' || r.luogo === 'palestra';
    case 'attrezzi':
      if (r.attrezzi.includes('manubri') && r.manubriKg.length === 0) return false;
      if (r.attrezzi.includes('elastico') && r.elastici.length === 0) return false;
      return true;
    case 'orario':
      return giorniPossibili(r.livello ?? 'principiante').includes(r.giorniSettimana) && MINUTI.includes(r.minuti);
    case 'zone': return r.zoneScelte === true;
    case 'sicurezza': return r.sic.maggiorenne === true && sicurezzaCompleta(r);
    default: return false;
  }
}

export const MESSAGGIO_PESO = 'Scrivi un peso tra 0,5 e 50 kg, per esempio 4 o 4,5.';

// Esito dell'aggiunta di un peso: 'aggiunto', 'doppione' e 'vuoto' sono silenziosi, 'rifiutato' ha un messaggio.
export function leggiPesoNuovo(testo, lista) {
  if (String(testo ?? '').trim() === '') return { esito: 'vuoto', lista };
  const kg = leggiPeso(testo);
  if (kg === null) return { esito: 'rifiutato', lista, messaggio: MESSAGGIO_PESO };
  if (lista.includes(kg)) return { esito: 'doppione', lista };
  return { esito: 'aggiunto', lista: aggiungiPeso(lista, kg) };
}

export function costruisciProfilo(r, oggi, precedente) {
  const casa = r.luogo === 'casa';
  const attrezzi = casa ? ATTREZZI_CASA.filter((a) => r.attrezzi.includes(a)) : [];
  return {
    obiettivo: r.obiettivo, focus: FOCUS.includes(r.focus) ? r.focus : 'equilibrio', livello: r.livello, luogo: r.luogo,
    attrezzi,
    manubriKg: attrezzi.includes('manubri') ? [...r.manubriKg].sort((a, b) => a - b) : [],
    elastici: attrezzi.includes('elastico') ? COLORI_ELASTICO.filter((c) => r.elastici.includes(c)) : [],
    giorniSettimana: r.giorniSettimana, minuti: r.minuti,
    zone: ZONE.filter((z) => r.zone.includes(z)),
    creatoIl: precedente?.creatoIl ?? oggi,
  };
}

export function costruisciSicurezza(r, oggi, precedente) {
  const s = {
    maggiorenne: r.sic.maggiorenne === true,
    cuore: r.sic.cuore === true, petto: r.sic.petto === true,
    gravidanza: r.sic.gravidanza === true, medico: r.sic.medico === true,
    confermaMedicoIl: null,
    compilataIl: oggi,
  };
  if (serveIlMedico(s) && r.confermaMedico === true && copre(r.confermatiSu, siDi(r))) {
    const vecchia = eData(precedente?.confermaMedicoIl)
      && DOMANDE_SICUREZZA.every((k) => s[k] !== true || precedente[k] === true);
    s.confermaMedicoIl = vecchia ? precedente.confermaMedicoIl : oggi;
  }
  return s;
}

// Modifica delle risposte di sicurezza dalle Impostazioni, sullo stato vivo. `cambio` è
// { domanda, valore } o { medico: boolean }. Stesse regole delle domande iniziali (rispondi, spuntaMedico,
// costruisciSicurezza). Se dopo la modifica la sicurezza non è a posto, scheda e seduta in corso si
// azzerano (carichi e storico restano). `rigenera` dice che la sicurezza è a posto e la scheda manca:
// chi chiama la rigenera.
export function cambiaSicurezza(stato, cambio, oggi) {
  if (!stato.sicurezza) return { rigenera: false };
  const r = rispostePartendoDa(stato.profilo, stato.sicurezza);
  if (typeof cambio.medico === 'boolean') spuntaMedico(r, cambio.medico);
  else rispondi(r, cambio.domanda, cambio.valore);
  stato.sicurezza = costruisciSicurezza(r, oggi, stato.sicurezza);
  if (applicaSicurezza(stato)) return { rigenera: false };
  return { rigenera: !stato.piano };
}

// Vero se la modifica chiuderebbe la sicurezza mentre c'è una seduta in corso con almeno una serie fatta
// (la seduta andrebbe persa). Senza `cambio` (le domande rifatte da capo, che rifanno sempre la scheda o la
// tolgono) la seduta si perde comunque: vero se c'è almeno una serie fatta. Non cambia lo stato.
export function perdeLaSeduta(stato, cambio, oggi) {
  const c = stato.inCorso;
  if (!c || !Array.isArray(c.esercizi) || !c.esercizi.some((e) => Array.isArray(e.serie) && e.serie.length > 0)) return false;
  if (!cambio) return true;
  const prova = { profilo: stato.profilo, sicurezza: stato.sicurezza, piano: stato.piano, inCorso: stato.inCorso };
  cambiaSicurezza(prova, cambio, oggi);
  return prova.sicurezza !== stato.sicurezza && !sicurezzaOk(prova.sicurezza);
}
