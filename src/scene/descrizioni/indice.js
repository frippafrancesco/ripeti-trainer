// Raccoglie le descrizioni di tutti i gruppi. Ogni gruppo ha il suo file e lo modifica una persona sola:
// per aggiungere un esercizio si scrive solo nel file del proprio gruppo, mai qui.
// Formato e istruzioni: LEGGIMI.md in questa cartella.
import { PILOTA } from './pilota.js';
import { IN_PIEDI } from './in-piedi.js';
import { A_TERRA } from './a-terra.js';
import { MACCHINE } from './macchine.js';
import { CAVI } from './cavi.js';

export const GRUPPI = { pilota: PILOTA, 'in-piedi': IN_PIEDI, 'a-terra': A_TERRA, macchine: MACCHINE, cavi: CAVI };

export const DESCRIZIONI = [].concat(PILOTA, IN_PIEDI, A_TERRA, MACCHINE, CAVI);
