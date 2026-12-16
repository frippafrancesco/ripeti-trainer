// Descrizioni delle scene: esercizi a terra o su panca (con le tenute).
// Formato, attrezzi, coordinate e controlli: LEGGIMI.md in questa cartella. Esempi completi: pilota.js.
// Si scrive solo qui dentro: un oggetto per esercizio nell'elenco qui sotto.

export const A_TERRA = [
  // Sdraiati con le spalle a terra (punto fermo «spalle»): il bacino sale e il busto si inclina.
  {
    id: 'ponte-glutei',
    fasi: ['Spingi', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza i glutei, che ti aiutano a salire le scale e a tenere stabile il bacino.',
    voce: 'Ora il ponte per i glutei. Stendi un tappetino e sdraiati sulla schiena, con le ginocchia piegate e i piedi a terra. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 12 },
    muscoli: ['glutei'],
    fermi: ['piedi', 'spalle'],
    attrezzi: [
      { tipo: 'tappetino', id: 'tappetino', centro: [0, 38], lunghezza: 140, larghezza: 50 },
    ],
    pose: [
      {
        t: 0,
        spalle: [0, 18, 0],
        busto: -90,
        testa: 4,
        braccia: { omero: [0.2, -0.25, 0.94], avambraccio: [0.1, -0.1, 1] },
        gambe: { caviglia: [13, 9, 78], ginocchio: [0.06, 1, 0.3] },
      },
      { t: 1, busto: -118, testa: 10 },
    ],
    parti: [
      { chiave: 'piedi', nome: 'Piedi', cosa: 'A terra, alla larghezza dei fianchi: spingi sui talloni.', punto: 'piede', colonna: 'destra' },
      { chiave: 'bacino', nome: 'Bacino', cosa: 'Sale finché spalle, bacino e ginocchia sono in linea.', punto: 'anca', colonna: 'destra' },
      { chiave: 'schiena', nome: 'Schiena', cosa: 'Non inarcarla in alto: la spinta viene dai glutei.', punto: 'schiena', colonna: 'sinistra' },
      { chiave: 'braccia', nome: 'Braccia', cosa: 'Stese lungo i fianchi, appoggiate a terra.', punto: 'mano', colonna: 'sinistra' },
    ],
  },
  // Pancia in giù sulle ginocchia. Cosce «a direzioni» parallele al busto (il ginocchio resta fermo a terra),
  // mani «a punto» ferme sul tappetino; il bacino scende con il petto.
  {
    id: 'piegamenti-sulle-ginocchia',
    fasi: ['Scendi piano', 'Spingi'],
    miniatura: 0,
    perche: 'Rinforza petto, spalle e braccia, e ti aiuta a spingere via un peso, per esempio quando ti rialzi da terra.',
    voce: 'Ora i piegamenti sulle ginocchia. Stendi un tappetino e appoggia ginocchia e mani, con le mani poco più larghe delle spalle. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 70, pitch: 12 },
    muscoli: ['pettorali', 'tricipiti'],
    fermi: ['mani', 'ginocchia'],
    attrezzi: [
      { tipo: 'tappetino', id: 'tappetino', centro: [0, 40] },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 37.9, 29.6],
        busto: 48.8,
        testa: 8,
        braccia: { mano: [22, 4, 66], gomito: [0.6, 0.4, -1], presa: [0, 0, 1] },
        gambe: { coscia: [0, -0.659, -0.752], tibia: [0.08, 0.5, -0.86], piede: 'libero' },
      },
      { t: 0.1, bacino: [0, 35.9, 31.6], busto: 52.6, gambe: { coscia: [0, -0.607, -0.795] } },
      { t: 0.2, bacino: [0, 33.8, 33.3], busto: 56.3, gambe: { coscia: [0, -0.555, -0.832] } },
      { t: 0.3, bacino: [0, 31.7, 34.8], busto: 59.8, gambe: { coscia: [0, -0.504, -0.864] } },
      { t: 0.4, bacino: [0, 29.7, 36.1], busto: 63.1, gambe: { coscia: [0, -0.452, -0.892] } },
      { t: 0.5, bacino: [0, 27.5, 37.3], busto: 66.4, gambe: { coscia: [0, -0.400, -0.917] } },
      { t: 0.6, bacino: [0, 25.4, 38.3], busto: 69.6, gambe: { coscia: [0, -0.348, -0.937] } },
      { t: 0.7, bacino: [0, 23.3, 39.2], busto: 72.8, gambe: { coscia: [0, -0.296, -0.955] } },
      { t: 0.8, bacino: [0, 21.2, 40.0], busto: 75.8, gambe: { coscia: [0, -0.245, -0.970] } },
      { t: 0.9, bacino: [0, 19.0, 40.6], busto: 78.9, gambe: { coscia: [0, -0.193, -0.981] } },
      { t: 1, bacino: [0, 16.9, 41.2], busto: 81.9, gambe: { coscia: [0, -0.141, -0.990] } },
    ],
    parti: [
      { chiave: 'mani', nome: 'Mani', cosa: 'Poco più larghe delle spalle, sotto di esse.', punto: 'mano', colonna: 'destra' },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Aperti di circa 45 gradi dal busto, non larghi.', punto: 'gomito', colonna: 'destra' },
      { chiave: 'corpo', nome: 'Corpo', cosa: 'In linea dalle ginocchia alla testa, senza piegare i fianchi.', punto: { corpo: 'anca', sposta: [0, 12, 0] }, colonna: 'destra' },
      { chiave: 'ginocchia', nome: 'Ginocchia', cosa: 'Sul tappetino, ferme per tutta la serie.', punto: 'ginocchio', colonna: 'sinistra' },
    ],
  },

  // Sdraiati con le ginocchia piegate. Il bacino resta a terra e solo il busto si solleva.
  {
    id: 'crunch',
    fasi: ['Solleva', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza i muscoli della pancia, che aiutano a stare dritti e a sollevarsi dal letto.',
    voce: 'Ora il crunch. Stendi un tappetino e sdraiati sulla schiena, con le ginocchia piegate e i piedi a terra. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 12 },
    muscoli: ['addominali'],
    fermi: ['bacino', 'piedi'],
    attrezzi: [
      { tipo: 'tappetino', id: 'tappetino', centro: [0, 0] },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 11, 0],
        busto: -90,
        testa: 22,
        braccia: { mano: { busto: [9, 56, 2] }, gomito: [1, 0.2, 0] },
        gambe: { caviglia: [13, 9, 40], ginocchio: [0.06, 1, 0.3] },
      },
      { t: 1, busto: -58, testa: 28 },
    ],
    parti: [
      { chiave: 'piedi', nome: 'Piedi', cosa: 'A terra, alla larghezza dei fianchi.', punto: 'piede' },
      { chiave: 'addome', nome: 'Addome', cosa: 'È lui che solleva le spalle: contrailo.', punto: 'addome' },
      { chiave: 'mani', nome: 'Mani', cosa: 'Ai lati della testa, senza tirare il collo.', punto: 'mano' },
      { chiave: 'collo', nome: 'Collo', cosa: 'Rilassato: lo sguardo va verso il soffitto.', punto: 'sguardo' },
    ],
  },

  // Tenuta sugli avambracci: figura ferma con un respiro leggero.
  {
    id: 'plank',
    fasi: ['Tieni', 'Tieni'],
    miniatura: 1,
    tenuta: { respiro: 0.8 },
    perche: 'Rinforza pancia e schiena e ti aiuta a tenere il corpo fermo e in linea.',
    voce: 'Ora il plank. Stendi un tappetino e appoggia gli avambracci a terra, con i gomiti sotto le spalle. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 12 },
    muscoli: ['addominali', 'glutei'],
    fermi: ['piedi', 'gomiti'],
    attrezzi: [
      { tipo: 'tappetino', id: 'tappetino', centro: [0, -45] },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 25, -42.7],
        busto: 77,
        testa: 15,
        braccia: { omero: [0, -1, 0], avambraccio: [0, 0.02, 1] },
        gambe: { caviglia: [10, 12, -114], tallone: 55, punta: [0, 0, -1] },
      },
      { t: 1 },
    ],
    parti: [
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Proprio sotto le spalle.', punto: 'gomito' },
      { chiave: 'corpo', nome: 'Corpo', cosa: 'In linea dalla testa ai talloni, senza bacino alto o basso.', punto: { corpo: 'anca', sposta: [0, 18, 0] }, colonna: 'destra' },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Sulle punte, vicini.', punto: 'piede', colonna: 'sinistra' },
      { chiave: 'testa', nome: 'Testa', cosa: 'In linea con la schiena, sguardo a terra.', punto: 'sguardo' },
    ],
  },

  // Tenuta di lato: lati diversi, punto fermo «spalle». Respiro leggero.
  {
    id: 'plank-laterale',
    fasi: ['Tieni', 'Tieni'],
    miniatura: 1,
    tenuta: { respiro: 0.8 },
    perche: 'Rinforza i fianchi e la pancia di lato e ti aiuta a restare dritto.',
    voce: 'Ora il plank laterale. Stendi un tappetino e sdraiati su un fianco, con il gomito sotto la spalla. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 45, pitch: 14 },
    muscoli: ['obliqui', 'addominali'],
    fermi: ['piedi', 'gomiti'],
    attrezzi: [
      { tipo: 'tappetino', id: 'tappetino', lungo: 'x', centro: [-40, 8] },
    ],
    pose: [
      {
        t: 0,
        spalle: [0, 53, 0],
        busto: { fianco: 72 },
        braccia: {
          sinistro: { omero: [0, -1, 0], avambraccio: [0, 0.02, 1] },
          destro: { mano: { busto: [6, -2, 9] } },
        },
        gambe: {
          sinistro: { caviglia: { busto: [4, -85, 3] }, punta: [0, 0, 1], suola: [-1, 0, 0] },
          destro: { caviglia: { busto: [4, -85, 3] }, punta: [0, 0, 1], suola: [1, 0, 0] },
        },
      },
      { t: 1 },
    ],
    parti: [
      { chiave: 'gomito', nome: 'Gomito', cosa: 'Proprio sotto la spalla.', punto: { corpo: 'gomito', lato: 'lontano' } },
      { chiave: 'anca', nome: 'Anca', cosa: 'Alta: non lasciarla cadere verso il pavimento.', punto: 'anca' },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Uno sopra l\'altro.', punto: 'piede' },
    ],
  },

  // Da seduti con la schiena sullo schienale. Mani «a punto», gomiti verso fuori e in basso.
  {
    id: 'press-con-manubri-da-seduto',
    fasi: ['Scendi piano', 'Spingi'],
    miniatura: 0,
    perche: 'Rinforza le spalle e le braccia e ti aiuta a sollevare un peso sopra la testa, per esempio per riporre una valigia.',
    voce: 'Ora il lento avanti con manubri da seduto. Prendi due manubri leggeri e siediti con la schiena ben appoggiata. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 35, pitch: 10 },
    muscoli: ['deltoidi anteriori', 'tricipiti'],
    fermi: ['bacino', 'piedi'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: 'auto', colonna: false, schienale: { angolo: 'auto', altezza: 70 } },
      { tipo: 'manubrio', id: 'manubri', presa: 'mani' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 54.5, 0],
        busto: -4,
        braccia: { mano: [20, 157, 4], gomito: [0.4, -1, -0.3], presa: [1, 0, 0] },
        gambe: { caviglia: [14, 9, 30], ginocchio: [0.05, 0.4, 1] },
      },
      { t: 0.5, braccia: { mano: [25, 131, 5], gomito: [0.55, -1, -0.2] } },
      { t: 1, braccia: { mano: [27, 102, 5], gomito: [0.6, -1, -0.2] } },
    ],
    parti: [
      { chiave: 'schienale', nome: 'Schienale', cosa: 'Schiena ben appoggiata per tutta la serie.', punto: { attrezzo: 'sedile', parte: 'schienale' }, colonna: 'destra' },
      { chiave: 'manubri', nome: 'Manubri', cosa: 'Alle spalle in basso, saliti sopra la testa in alto.', punto: { attrezzo: 'manubri' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Un po\' avanti rispetto al busto, non larghi.', punto: 'gomito', colonna: 'destra' },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Ben piantati a terra.', punto: 'piede' },
    ],
  },
];
