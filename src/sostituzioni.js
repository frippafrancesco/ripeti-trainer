// Alternative a un esercizio («Macchina occupata?»). Modulo puro.
import { esercizioAmmesso } from './piano.js';
import { LIVELLI } from './catalogo.js';

// Stesso schema, almeno un muscolo principale in comune, ammesso per il profilo (scena, livello,
// attrezzi, zone). Ordine: stesso tipo di carico, poi livello più vicino, poi nome. Al massimo 4.
export function alternative(esercizio, profilo, catalogo, conScena, { escludi = [] } = {}) {
  const fuori = new Set([esercizio.id, ...escludi]);
  const muscoli = new Set(esercizio.muscoli.principali);
  const livello = (e) => LIVELLI.indexOf(e.livello);
  const distanza = (e) => Math.abs(livello(e) - livello(esercizio));
  const stessoCarico = (e) => (e.carico.tipo === esercizio.carico.tipo ? 0 : 1);
  return catalogo
    .filter((e) => !fuori.has(e.id)
      && e.schema === esercizio.schema
      && e.muscoli.principali.some((m) => muscoli.has(m))
      && esercizioAmmesso(e, profilo, conScena))
    .sort((a, b) => stessoCarico(a) - stessoCarico(b)
      || distanza(a) - distanza(b)
      || a.nome.localeCompare(b.nome, 'it'))
    .slice(0, 4);
}
