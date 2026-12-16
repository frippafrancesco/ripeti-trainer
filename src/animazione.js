// Un solo ciclo di animazione per tutta la pagina (dalla prova): ogni animatore riceve
// dt (secondi dal fotogramma prima, al massimo 0,25) e l'ora del fotogramma.
// Un animatore si toglie con ferma(f), anche da dentro sé stesso, o da solo se va in errore; senza animatori il ciclo si ferma.
const animatori = new Set();
let raf = 0;
let ultimo = 0;

function giro(ora) {
  const dt = ultimo ? Math.min(0.25, (ora - ultimo) / 1000) : 0;
  ultimo = ora;
  for (const a of [...animatori]) {
    // Un animatore in errore si toglie: gli altri e il ciclo vanno avanti.
    try { a(dt, ora); } catch (e) { animatori.delete(a); console.error(e); }
  }
  if (animatori.size) raf = requestAnimationFrame(giro);
  else { raf = 0; ultimo = 0; }
}

export function anima(f) {
  animatori.add(f);
  if (!raf) { ultimo = 0; raf = requestAnimationFrame(giro); }
}

export function ferma(f) {
  animatori.delete(f);
}
