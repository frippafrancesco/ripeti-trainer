// Catalogo di tutte le frasi che l'app dice a voce.
// Ogni chiave può avere una clip registrata in audio/<chiave>.mp3 (elencata in audio/elenco.json);
// se la clip non c'è, la voce di sistema legge il testo qui sotto.
// Nessuna frase viene composta al volo: per cambiare cosa si sente, si cambia questo file;
// fanno eccezione le frasi di preparazione delle scene descritte, che stanno nella loro descrizione
// (campo «voce», in scene/descrizioni/) e arrivano qui con frasiPreparazione().
import { frasiPreparazione } from './scene/registro.js';

export const FRASI = {
  // Numeri: ripetizioni e conto alla rovescia
  n1: 'Uno.',
  n2: 'Due.',
  n3: 'Tre.',
  n4: 'Quattro.',
  n5: 'Cinque.',
  n6: 'Sei.',
  n7: 'Sette.',
  n8: 'Otto.',
  n9: 'Nove.',
  n10: 'Dieci.',
  n11: 'Undici.',
  n12: 'Dodici.',
  n13: 'Tredici.',
  n14: 'Quattordici.',
  n15: 'Quindici.',
  n16: 'Sedici.',
  n17: 'Diciassette.',
  n18: 'Diciotto.',
  n19: 'Diciannove.',
  n20: 'Venti.',

  // Preparazione dell'attrezzo: una per esercizio
  // La chiave è «prep_» più l'id dell'esercizio nel catalogo.
  'prep_lat-machine': 'Si comincia. Lat machine. Regola il fermo sulle cosce e scegli un peso leggero. Quando sei pronto, tocca Inizia la serie.',
  'prep_squat-a-corpo-libero': 'Ora lo squat a corpo libero. Ti basta uno spazio libero di due passi. Quando sei pronto, tocca Inizia la serie.',
  'prep_distensioni-con-manubri-su-panca': 'Ora la panca con manubri. Trova una panca piana e due manubri leggeri. Quando sei pronto, tocca Inizia la serie.',

  ...frasiPreparazione(),
  prep_generico: 'Prepara l\'attrezzo. Quando sei pronto, tocca Inizia la serie.',

  // Serie di prova e peso
  prova_serie: 'Serie di prova: otto ripetizioni leggere. Poi mi dici com\'è andata.',
  giudizio: 'Com\'è andata? Facile, giusto o troppo?',
  cambia_lato: 'Cambia lato.',
  peso_fissato: 'Bene: questo è il tuo punto di partenza.',
  peso_noto: 'Bene: si parte dal tuo peso. Quando sei pronto, tocca Inizia la serie.',

  // Durante la serie
  via: 'Via!',
  meta_a: 'Metà serie.',
  meta_b: 'Sei a metà.',
  ancora: 'Ancora una.',

  // Recupero
  rec_a: 'Serie finita. Ottimo lavoro. Respira con calma. Quando sei pronto, tocca Inizia la serie.',
  rec_b: 'Fatto. Bel controllo. Respira e recupera. Quando sei pronto, tocca Inizia la serie.',
  rec_c: 'Serie finita. Bene così. Prenditi il tuo tempo. Quando sei pronto, tocca Inizia la serie.',
  rec_finito: 'Recupero finito. Quando sei pronto, tocca Inizia la serie.',

  // Pausa e preferenze
  pausa: 'Pausa. Per ripartire, tocca Riprendi.',
  riprendi: 'Si riparte.',
  voce_attiva: 'Voce attiva.',
  prova: 'Ciao! Sono la voce del tuo allenamento. Mi senti bene?',

  // Riepilogo
  fine_ok: 'Allenamento finito! Ottimo lavoro, ci vediamo alla prossima.',
  fine_parziale: 'Allenamento terminato. Va bene così.',
};
