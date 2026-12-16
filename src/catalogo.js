// Catalogo degli esercizi: costanti, carichi per attrezzo, validazione, lettura.
export const SCHEMI = ['gambe-squat', 'gambe-anca', 'gambe-affondo', 'spinta-orizzontale', 'spinta-verticale', 'tirata-orizzontale', 'tirata-verticale', 'braccia-bicipiti', 'braccia-tricipiti', 'spalle-isolamento', 'polpacci', 'core', 'mobilita'];
export const SCHEMI_SCHEDA = SCHEMI.filter((s) => s !== 'mobilita');
export const LIVELLI = ['principiante', 'intermedio', 'esperto'];
export const ZONE = ['spalla', 'schiena', 'ginocchio', 'polso-gomito', 'anca', 'collo'];
export const TIPI_CARICO = ['kg', 'elastico', 'corpo', 'tenuta'];
export const COLORI_ELASTICO = ['giallo', 'rosso', 'verde', 'blu', 'nero'];

export const ATTREZZI = ['anelli', 'bilanciere', 'cavi', 'corpo-libero', 'elastico', 'kettlebell', 'macchina', 'manubri', 'panca', 'parallele', 'rack', 'sbarra-trazioni', 'sedia-o-rialzo', 'tappetino'];
export const ATTREZZI_CASA = ['manubri', 'elastico', 'panca', 'sbarra-trazioni', 'tappetino'];
export const SEMPRE_A_CASA = ['corpo-libero', 'sedia-o-rialzo'];
export const ATTREZZI_PALESTRA = ATTREZZI.filter((a) => a !== 'anelli');

// Valori da `da` ad `a` compresi, ogni `passo`, arrotondati al centesimo.
export const passi = (da, a, passo) => { const r = []; for (let v = da; v <= a + 1e-9; v += passo) r.push(Math.round(v * 100) / 100); return r; };

export const CARICO_PER_ATTREZZO = {
  manubri: { scala: [...passi(1, 10, 1), ...passi(12, 40, 2)], partenza: { multi: 4, iso: 2 }, passiProva: 2 },
  bilanciere: { da: 10, a: 200, passo: 2.5, partenza: { multi: 20, iso: 10 }, passiProva: 2 },
  macchina: { da: 5, a: 200, passo: 5, partenza: { multi: 10, iso: 5 }, passiProva: 2 },
  cavi: { da: 2.5, a: 100, passo: 2.5, partenza: { multi: 10, iso: 5 }, passiProva: 2 },
  kettlebell: { scala: [4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32], partenza: { multi: 8, iso: 4 }, passiProva: 1 },
  zavorra: { da: 2.5, a: 60, passo: 2.5, partenza: { multi: 2.5, iso: 2.5 }, passiProva: 1 },
};
export const TENUTA = { da: 5, a: 60, passo: 5 };

const PARTI = ['discesa', 'tirata', 'spinta'];
const intero = (n) => Number.isInteger(n);

export function validaVoce(voce, ids) {
  const err = [];
  if (!voce || typeof voce !== 'object') return ['voce non valida'];
  for (const k of ['id', 'nome', 'schema', 'tipo', 'livello', 'dove', 'attrezzi', 'muscoli', 'zone', 'ritmo', 'ripetizioni', 'esecuzione', 'errore', 'carico', 'per_lato']) {
    if (voce[k] === undefined) err.push(`manca ${k}`);
  }
  if (err.length) return err;
  if (typeof voce.id !== 'string' || !voce.id) err.push('id non valido');
  if (typeof voce.nome !== 'string' || !voce.nome) err.push('nome non valido');
  if (!SCHEMI.includes(voce.schema)) err.push('schema sconosciuto');
  if (!LIVELLI.includes(voce.livello)) err.push('livello sconosciuto');
  if (!Array.isArray(voce.attrezzi) || !voce.attrezzi.length || !voce.attrezzi.every((a) => ATTREZZI.includes(a))) err.push('attrezzi non validi');
  if (!Array.isArray(voce.zone) || !voce.zone.every((z) => ZONE.includes(z))) err.push('zone non valide');
  const r = voce.ritmo;
  if (r && typeof r === 'object' && 'tenuta' in r) {
    if (!(r.tenuta > 0)) err.push('ritmo di tenuta non valido');
  } else if (!r || !(intero(r.a) && r.a > 0 && intero(r.b) && r.b >= 0 && intero(r.pa) && r.pa >= 0 && intero(r.pb) && r.pb >= 0 && PARTI.includes(r.parte))) {
    err.push('ritmo non valido');
  }
  const p = voce.ripetizioni;
  if (!p || typeof p !== 'object') err.push('ripetizioni non valide');
  else if ('secondi' in p) { if (!(p.secondi > 0)) err.push('secondi non validi'); }
  else if (!(p.min >= 1 && p.max >= p.min)) err.push('ripetizioni non valide');
  for (const k of ['piu_facile', 'piu_difficile']) {
    if (voce[k] !== null && !(typeof voce[k] === 'string' && ids.has(voce[k]))) err.push(`${k} rimanda a un esercizio che non c'è`);
  }
  const c = voce.carico;
  if (!c || typeof c !== 'object' || !TIPI_CARICO.includes(c.tipo)) err.push('tipo di carico non valido');
  else if (c.tipo === 'kg') {
    if (!Object.prototype.hasOwnProperty.call(CARICO_PER_ATTREZZO, c.attrezzo)) err.push('attrezzo del carico sconosciuto');
    else if (c.attrezzo !== 'zavorra' && !voce.attrezzi.includes(c.attrezzo)) err.push('attrezzo del carico non tra gli attrezzi');
    if (!(c.partenza > 0)) err.push('partenza non valida');
  }
  if (typeof voce.per_lato !== 'boolean') err.push('per_lato non booleano');
  if (!Array.isArray(voce.esecuzione) || voce.esecuzione.length !== 3 || !voce.esecuzione.every((s) => typeof s === 'string' && s)) err.push('esecuzione non di 3 frasi');
  return err;
}

export function trovaEsercizio(id, catalogo) {
  return catalogo.find((e) => e.id === id);
}

export async function caricaCatalogo(prendi = fetch) {
  const risposta = await prendi(new URL('../dati/catalogo-esercizi.json', import.meta.url));
  if (!risposta || !risposta.ok) throw new Error('Catalogo non raggiungibile');
  const dati = await risposta.json();
  if (!Array.isArray(dati) || !dati.length) throw new Error('Catalogo non valido');
  const ids = new Set(dati.map((e) => e && e.id));
  for (const e of dati) {
    const errori = validaVoce(e, ids);
    if (errori.length) throw new Error(`Catalogo non valido (${e && e.id}): ${errori[0]}`);
  }
  return dati;
}
