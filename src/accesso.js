// Chi può andare dove e cosa resta quando la sicurezza non è a posto. Modulo puro, senza DOM.
import { sicurezzaOk } from './profilo.js';

// Con la sicurezza non a posto non restano una scheda né una seduta in corso; carichi e storico sì.
// Modifica `stato` e dice se ha tolto qualcosa (vero quando la sicurezza non è a posto).
export function applicaSicurezza(stato) {
  if (sicurezzaOk(stato.sicurezza)) return false;
  stato.piano = null;
  stato.inCorso = null;
  return true;
}

// Dove porta davvero il percorso `nome` (`note`: i nomi delle schermate che esistono). Senza profilo solo le
// domande; percorso sconosciuto → Oggi; senza sicurezza a posto niente allenamento (Oggi mostra il riquadro).
export function destinazione(nome, stato, note) {
  if (!stato.profilo) return 'accoglienza';
  if (!note.includes(nome)) return 'oggi';
  if (nome === 'allenamento' && !sicurezzaOk(stato.sicurezza)) return 'oggi';
  return nome;
}
