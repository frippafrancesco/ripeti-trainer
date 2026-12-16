// Service worker: precache dei file statici, prima la cache poi la rete.
// Cambiando VERSIONE_CACHE (e l'elenco qui sotto) l'app si aggiorna e le cache vecchie spariscono.
// Il nome non inizia con «ripeti-»: il service worker della prima Ripeti cancella ogni cache con quel prefisso,
// se le due app finiscono sullo stesso indirizzo.
const VERSIONE_CACHE = 'trainer-ripeti-5';
// Le cache vecchie di questa app (prima del 3 si chiamavano «ripeti-trainer-<n>»): solo queste si cancellano.
const PREFISSI_VECCHI = ['trainer-ripeti-', 'ripeti-trainer-'];

const FILE = [
  './',
  './index.html',
  './tema-a.css',
  './app.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './dati/catalogo-esercizi.json',
  './src/app.js',
  './src/h.js',
  './src/ui.js',
  './src/versione.js',
  './src/formato.js',
  './src/store.js',
  './src/catalogo.js',
  './src/domande.js',
  './src/accesso.js',
  './src/profilo.js',
  './src/piano.js',
  './src/progressione.js',
  './src/seduta.js',
  './src/ritmo.js',
  './src/vista.js',
  './src/guida.js',
  './src/sostituzioni.js',
  './src/calendario.js',
  './src/voce.js',
  './src/frasi.js',
  './src/audio/elenco.json',
  './src/timer.js',
  './src/statistiche.js',
  './src/grafico.js',
  './src/animazione.js',
  './src/disegno.js',
  './src/scene/registro.js',
  './src/scene/scena-a.js',
  './src/scene/scena-base.js',
  './src/scene/scena-panca.js',
  './src/scene/scena-squat.js',
  './src/scene/stili-disegno.js',
  './src/scene/stili-scena.js',
  './src/scene/scena-descritta.js',
  './src/scene/attrezzi.js',
  './src/scene/muscoli.js',
  './src/scene/descrizioni/indice.js',
  './src/scene/descrizioni/pilota.js',
  './src/scene/descrizioni/in-piedi.js',
  './src/scene/descrizioni/a-terra.js',
  './src/scene/descrizioni/macchine.js',
  './src/scene/descrizioni/cavi.js',
  './src/schermate/accoglienza.js',
  './src/schermate/oggi.js',
  './src/schermate/vista-piano.js',
  './src/schermate/guarda.js',
  './src/schermate/impostazioni.js',
  './src/schermate/rovinati.js',
  './src/schermate/allenamento.js',
  './src/schermate/progressi.js',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(VERSIONE_CACHE);
    // Ogni file a parte: un file mancante non deve impedire l'installazione.
    await Promise.allSettled(FILE.map((f) => cache.add(new Request(f, { cache: 'reload' }))));
  })());
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const nomi = await caches.keys();
    await Promise.all(nomi.filter((n) => PREFISSI_VECCHI.some((p) => n.startsWith(p)) && n !== VERSIONE_CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (evento) => {
  if (evento.data && evento.data.tipo === 'SALTA_ATTESA') self.skipWaiting();
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  if (richiesta.method !== 'GET') return;
  const url = new URL(richiesta.url);
  if (url.origin !== self.location.origin) return;
  evento.respondWith((async () => {
    const cache = await caches.open(VERSIONE_CACHE);
    const trovato = await cache.match(richiesta, { ignoreSearch: true });
    if (trovato) return trovato;
    try {
      const risposta = await fetch(richiesta);
      // Un file mancato all'installazione entra in cache alla prima richiesta riuscita.
      if (risposta && risposta.ok && risposta.type === 'basic') {
        try { await cache.put(richiesta, risposta.clone()); } catch { /* spazio finito: si serve lo stesso */ }
      }
      return risposta;
    } catch {
      if (richiesta.mode === 'navigate') {
        const home = await cache.match('./index.html');
        if (home) return home;
      }
      return new Response('Senza connessione', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
