// Timer del recupero. Modulo puro: il conto si basa su un orario di fine (`fineAlle`, in millisecondi),
// non su un contatore, così regge la sospensione del telefono e il ricaricamento della pagina.

export function nuovoRecupero(secondi, adesso) {
  return { fineAlle: adesso + Math.max(0, Number(secondi) || 0) * 1000 };
}

// Secondi interi che mancano, arrotondati per eccesso (a 9,2 s mancanti si legge 10). Mai negativo.
export function rimanenti(recupero, adesso) {
  if (!recupero || typeof recupero.fineAlle !== 'number') return 0;
  return Math.max(0, Math.ceil((recupero.fineAlle - adesso) / 1000));
}

// Sposta la fine di `delta` secondi (anche negativi). Se si passa `adesso`, la fine non va prima di adesso.
export function aggiungi(recupero, delta, adesso) {
  let fine = recupero.fineAlle + (Number(delta) || 0) * 1000;
  if (typeof adesso === 'number') fine = Math.max(fine, adesso);
  return { ...recupero, fineAlle: fine };
}

// Frazione di recupero trascorsa (0..1), per l'anello.
export function avanzamento(recupero, totaleSecondi, adesso) {
  if (!(totaleSecondi > 0)) return 1;
  const mancano = Math.max(0, (recupero.fineAlle - adesso) / 1000);
  return Math.min(1, Math.max(0, 1 - mancano / totaleSecondi));
}
