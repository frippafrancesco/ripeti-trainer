// Profilo, pesi di casa e controlli di sicurezza. Modulo puro, senza DOM né date nascoste.
import { LIVELLI, ZONE, COLORI_ELASTICO, ATTREZZI_CASA, SEMPRE_A_CASA, ATTREZZI_PALESTRA } from './catalogo.js';

export const OBIETTIVI = ['tonificare', 'dimagrire', 'forza', 'stare-meglio'];
export const MINUTI = [30, 45, 60];
// Su cosa puntare: tutto il corpo in modo equilibrato (predefinito) o più lavoro per gambe e glutei.
// Un profilo salvato prima della domanda non ha il campo e vale «equilibrio».
export const FOCUS = ['equilibrio', 'gambe-glutei'];
export const focusDi = (profilo) => (profilo?.focus === 'gambe-glutei' ? 'gambe-glutei' : 'equilibrio');

export const eData = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const eLista = (l) => Array.isArray(l);

export function attrezziDisponibili(profilo) {
  if (profilo.luogo === 'palestra') return [...ATTREZZI_PALESTRA];
  return [...new Set([...SEMPRE_A_CASA, ...(profilo.attrezzi || [])])];
}

// Peso di un manubrio scritto dalla persona («4», «4,5 kg», «3.75»): arrotondato al quarto di chilo, da 0,5 a 50.
export function leggiPeso(testo) {
  const m = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec(String(testo ?? '').trim());
  if (!m) return null;
  const kg = Math.round(Number(m[1].replace(',', '.')) * 4) / 4;
  return kg >= 0.5 && kg <= 50 ? kg : null;
}

export function aggiungiPeso(lista, kg) {
  return [...new Set([...lista, kg])].sort((a, b) => a - b);
}

export function giorniPossibili(livello) {
  return livello === 'principiante' ? [2, 3] : [2, 3, 4, 5];
}

export function profiloValido(p) {
  if (!p || typeof p !== 'object') return false;
  if (!OBIETTIVI.includes(p.obiettivo) || !LIVELLI.includes(p.livello)) return false;
  if (p.luogo !== 'casa' && p.luogo !== 'palestra') return false;
  if (!eLista(p.attrezzi) || !eLista(p.manubriKg) || !eLista(p.elastici) || !eLista(p.zone)) return false;
  if (!giorniPossibili(p.livello).includes(p.giorniSettimana)) return false;
  if (!MINUTI.includes(p.minuti)) return false;
  if (p.focus !== undefined && !FOCUS.includes(p.focus)) return false;
  if (!p.zone.every((z) => ZONE.includes(z))) return false;
  if (!p.elastici.every((e) => COLORI_ELASTICO.includes(e))) return false;
  if (!p.manubriKg.every((k) => typeof k === 'number' && k >= 0.5 && k <= 50 && Number.isInteger(k * 4))) return false;
  if (new Set(p.manubriKg).size !== p.manubriKg.length) return false;
  if (!eData(p.creatoIl)) return false;
  if (p.luogo === 'casa') {
    if (!p.attrezzi.every((a) => ATTREZZI_CASA.includes(a))) return false;
    if (p.attrezzi.includes('manubri') && p.manubriKg.length === 0) return false;
  }
  return true;
}

export function serveIlMedico(s) {
  return !!s && (s.cuore === true || s.petto === true || s.gravidanza === true || s.medico === true);
}

export function sicurezzaOk(s) {
  if (!s || s.maggiorenne !== true) return false;
  return !serveIlMedico(s) || eData(s.confermaMedicoIl);
}
