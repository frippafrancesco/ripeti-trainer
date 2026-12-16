// Descrizioni delle scene: esercizi ai cavi.
// Formato, attrezzi, coordinate e controlli: LEGGIMI.md in questa cartella. Esempi completi: pilota.js.
// Si scrive solo qui dentro: un oggetto per esercizio nell'elenco qui sotto.

export const CAVI = [
  {
    id: 'lat-machine-presa-neutra',
    fasi: ['Tira', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza la schiena e ti aiuta a tirare verso di te, per esempio quando apri una porta pesante.',
    voce: 'Ora la lat machine con la presa neutra. Siediti, blocca le cosce sotto il cuscinetto e afferra il triangolo. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 66, pitch: 10 },
    muscoli: ['dorsali'],
    fermi: ['piedi', 'bacino'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 48, 2], profondita: 40, larghezza: 36 },
      { tipo: 'cuscinetto', id: 'fermo', segue: 'cosce-sopra', fisso: true },
      { tipo: 'cavo', id: 'cavo', carrucola: [0, 198, 14], torre: [0, -34], altezza: 208, maniglia: 'triangolo' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 58.5, 0],
        busto: 0,
        braccia: { mano: [5, 152, 14], gomito: [0.2, -0.3, -1], presa: [0, 1, 0.3] },
        gambe: { caviglia: [12, 9, 50], ginocchio: [0.05, 1, 0.3] },
      },
      { t: 0.5, busto: -4, braccia: { mano: [5, 128, 38], gomito: [0.2, -0.6, -1] } },
      { t: 1, busto: -8, braccia: { mano: [5, 108, 26], gomito: [0.2, -1, -0.5] } },
    ],
    parti: [
      { chiave: 'fermo', nome: 'Fermo cosce', cosa: 'Regolalo finché ti blocca le cosce.', punto: { attrezzo: 'fermo' } },
      { chiave: 'maniglia', nome: 'Triangolo', cosa: 'Afferralo con i palmi che si guardano.', punto: { attrezzo: 'cavo', parte: 'maniglia' } },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'cavo', parte: 'perno' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Portali giù, vicino al busto.', punto: 'gomito', colonna: 'sinistra' },
      { chiave: 'schiena', nome: 'Schiena', cosa: 'Non piegarti all\'indietro per aiutarti.', punto: 'schiena' },
    ],
  },
  {
    id: 'curl-al-cavo',
    fasi: ['Piega', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza la parte davanti del braccio, utile per sollevare e portare le borse.',
    voce: 'Ora il curl ai cavi. Mettiti davanti al cavo basso con i gomiti vicini al busto e prendi la sbarra. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 8 },
    muscoli: ['bicipiti'],
    fermi: ['piedi', 'gomiti'],
    attrezzi: [
      { tipo: 'cavo', id: 'cavo', carrucola: [0, 18, 52], torre: [0, 70], altezza: 200, maniglia: 'sbarra' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, 0],
        busto: 0,
        braccia: { omero: [0.05, -1, -0.05], avambraccio: [0, -1, 0.3], presa: [1, 0, 0] },
        gambe: { caviglia: [14, 9, 0] },
      },
      { t: 1, braccia: { avambraccio: [0, 0.75, 0.65] } },
    ],
    parti: [
      { chiave: 'maniglia', nome: 'Sbarra', cosa: 'Presa con i palmi in alto.', punto: { attrezzo: 'cavo', parte: 'maniglia' } },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'cavo', parte: 'perno' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Fermi vicino al busto.', punto: 'gomito' },
      { chiave: 'schiena', nome: 'Busto', cosa: 'Stai dritto, senza dondolare.', punto: 'schiena' },
    ],
  },
  {
    id: 'pushdown-ai-cavi',
    fasi: ['Spingi', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza la parte dietro del braccio, utile per spingere e per stendere il braccio.',
    voce: 'Ora il pushdown ai cavi. Mettiti davanti al cavo alto con i gomiti ai fianchi e prendi la sbarra. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 108, pitch: 10 },
    muscoli: ['tricipiti'],
    fermi: ['piedi', 'gomiti'],
    attrezzi: [
      { tipo: 'cavo', id: 'cavo', carrucola: [0, 205, 42], torre: [0, 62], altezza: 215, maniglia: 'sbarra' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, 0],
        busto: 8,
        braccia: { omero: [0.06, -1, -0.02], avambraccio: [-0.06, 0.35, 0.94], presa: [1, 0, 0] },
        gambe: { caviglia: [14, 9, 0] },
      },
      { t: 1, braccia: { avambraccio: [-0.1, -0.75, 0.62] } },
    ],
    parti: [
      { chiave: 'maniglia', nome: 'Sbarra', cosa: 'Presa con i palmi in basso.', punto: { attrezzo: 'cavo', parte: 'maniglia' }, colonna: 'destra' },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'cavo', parte: 'perno' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Fermi ai fianchi per tutto il movimento.', punto: 'gomito', colonna: 'sinistra' },
      { chiave: 'schiena', nome: 'Busto', cosa: 'Stai dritto, senza dondolare.', punto: 'schiena' },
    ],
  },
];
