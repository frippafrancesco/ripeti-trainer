// Descrizioni delle scene: esercizi in piedi con pesi liberi o a corpo libero.
// Formato, attrezzi, coordinate e controlli: LEGGIMI.md in questa cartella. Esempi completi: pilota.js.
// Si scrive solo qui dentro: un oggetto per esercizio nell'elenco qui sotto.

export const IN_PIEDI = [
  // Goblet squat. Manubrio verticale tenuto al petto (si muove con il busto), piedi fermi, bacino che scende e va indietro.
  {
    id: 'goblet-squat',
    fasi: ['Scendi piano', 'Risali'],
    miniatura: 0.9,
    perche: 'Rinforza cosce e glutei e ti insegna ad abbassarti e rialzarti con la schiena alta, come quando ti siedi o prendi qualcosa da terra.',
    voce: 'Ora il goblet squat. Prendi un manubrio e tienilo davanti al petto con le due mani, piedi un po\' più larghi delle anche. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 70, pitch: 10 },
    muscoli: ['quadricipiti', 'glutei'],
    fermi: ['piedi'],
    attrezzi: [
      { tipo: 'manubrio', id: 'manubrio', presa: 'tra-le-mani', asse: [0, 1, 0] },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, 0],
        busto: 0,
        braccia: { mano: { busto: [4, 33, 14] }, gomito: [0.15, -1, -0.15], presa: [0, 1, 0] },
        gambe: { caviglia: [14, 9, 0], ginocchio: [0.25, 0, 1], punta: [0.35, 0, 1] },
      },
      { t: 0.5, bacino: [0, 72, -13], busto: 16 },
      { t: 1, bacino: [0, 54, -22], busto: 30 },
    ],
    parti: [
      { chiave: 'manubrio', nome: 'Manubrio', cosa: 'Davanti al petto, tenuto con le due mani.', punto: { attrezzo: 'manubrio' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Verso il basso, dentro le ginocchia.', punto: 'gomito' },
      { chiave: 'schiena', nome: 'Schiena', cosa: 'Alta e dritta, senza cadere in avanti.', punto: 'schiena' },
      { chiave: 'ginocchia', nome: 'Ginocchia', cosa: 'Seguono la direzione delle punte dei piedi.', punto: 'ginocchio' },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Tutta la pianta a terra, anche i talloni.', punto: 'piede' },
    ],
  },

  // Affondo indietro. Il piede davanti resta fermo, l'altro fa un passo indietro e appoggia le dita; il bacino scende.
  {
    id: 'affondi-indietro',
    fasi: ['Scendi piano', 'Risali'],
    miniatura: 0.9,
    perche: 'Rinforza cosce e glutei una gamba alla volta e allena l\'equilibrio, utile quando sali le scale o cammini su un terreno irregolare.',
    voce: 'Ora gli affondi indietro. Stai in piedi con i piedi vicini e le braccia lungo il corpo. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 8 },
    muscoli: ['quadricipiti', 'glutei'],
    attrezzi: [],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, 0],
        busto: 0,
        braccia: { omero: [0.08, -1, 0], avambraccio: [0.03, -1, 0.08] },
        gambe: {
          sinistro: { caviglia: [10, 9, 0], ginocchio: [0.05, 0, 1] },
          destro: { caviglia: [10, 9, 0], ginocchio: [0.05, 0, 1] },
        },
      },
      {
        t: 1,
        bacino: [0, 62, -30],
        busto: 4,
        gambe: {
          destro: { caviglia: [10, 9, -78], ginocchio: [0, -1, -0.2], tallone: 55 },
        },
      },
    ],
    parti: [
      { chiave: 'passo', nome: 'Passo', cosa: 'Lungo abbastanza da far scendere il ginocchio posteriore.', punto: { corpo: 'piede', sposta: [0, 0, -10] } },
      { chiave: 'anteriore', nome: 'Gamba davanti', cosa: 'Il ginocchio sta sopra la caviglia, il peso sul piede davanti.', punto: { corpo: 'ginocchio', lato: 'lontano' } },
      { chiave: 'posteriore', nome: 'Ginocchio dietro', cosa: 'Scende piano verso terra, senza appoggiarsi.', punto: { corpo: 'ginocchio', sposta: [0, -14, -12] } },
      { chiave: 'busto', nome: 'Busto', cosa: 'Alto e dritto, spalle sopra il bacino.', punto: 'schiena' },
    ],
  },

  // Affondo sul posto. I piedi restano fermi in un passo lungo (davanti a piatto, dietro sulle dita); scende e risale solo il bacino.
  {
    id: 'affondi-sul-posto',
    fasi: ['Scendi piano', 'Risali'],
    miniatura: 0.9,
    perche: 'Rinforza cosce e glutei una gamba alla volta e allena l\'equilibrio, utile quando sali le scale o cammini su un terreno irregolare.',
    voce: 'Ora gli affondi sul posto. Fai un passo lungo in avanti e tieni i piedi fermi così, con le braccia lungo il corpo. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 8 },
    muscoli: ['quadricipiti', 'glutei'],
    fermi: ['piedi'],
    attrezzi: [],
    pose: [
      {
        t: 0,
        bacino: [0, 85, 0],
        busto: 2,
        braccia: { omero: [0.08, -1, 0], avambraccio: [0.03, -1, 0.08] },
        gambe: {
          destro: { caviglia: [10, 9, 40], ginocchio: [0.05, 0, 1] },
          sinistro: { caviglia: [10, 9, -45], ginocchio: [0, -1, -0.2], tallone: 55 },
        },
      },
      { t: 1, bacino: [0, 64, 0], busto: 4 },
    ],
    parti: [
      { chiave: 'passo', nome: 'Passo', cosa: 'Lungo abbastanza da far scendere il ginocchio posteriore.', punto: { corpo: 'piede' } },
      { chiave: 'anteriore', nome: 'Gamba davanti', cosa: 'Il ginocchio sta sopra la caviglia, il peso sul piede davanti.', punto: 'ginocchio' },
      { chiave: 'posteriore', nome: 'Ginocchio dietro', cosa: 'Scende piano verso terra, senza appoggiarsi.', punto: { corpo: 'ginocchio', lato: 'lontano' } },
      { chiave: 'busto', nome: 'Busto', cosa: 'Alto e dritto, spalle sopra il bacino.', punto: 'schiena' },
    ],
  },

  // Calf raise a corpo libero. Le dita restano a terra, i talloni salgono e il bacino sale e va un poco avanti.
  {
    id: 'calf-raise-a-corpo-libero',
    fasi: ['Sali', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza i polpacci, che ti spingono quando cammini, corri o sali le scale e aiutano le caviglie a restare stabili.',
    voce: 'Ora il calf raise a corpo libero. Stai in piedi con i piedi alla larghezza dei fianchi, su un pavimento piano. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 6 },
    muscoli: ['polpacci'],
    fermi: ['piedi'],
    attrezzi: [],
    pose: [
      {
        t: 0,
        bacino: [0, 93, 0],
        busto: 0,
        braccia: { omero: [0.08, -1, 0], avambraccio: [0.03, -1, 0.08] },
        gambe: { caviglia: [10, 9, 0], ginocchio: [0.05, 0, 1] },
      },
      { t: 1, bacino: [0, 102, 6], gambe: { tallone: 50 } },
    ],
    parti: [
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Alla larghezza dei fianchi, punte avanti.', punto: 'piede' },
      { chiave: 'talloni', nome: 'Talloni', cosa: 'Sali il più possibile, poi scendi fino a toccare terra.', punto: 'tallone' },
      { chiave: 'ginocchia', nome: 'Ginocchia', cosa: 'Quasi tese, senza bloccarle.', punto: 'ginocchio' },
      { chiave: 'busto', nome: 'Busto', cosa: 'Dritto: sali senza dondolare.', punto: 'schiena' },
    ],
  },

  // Alzate laterali. Busto e piedi fermi; le braccia, appena piegate ai gomiti, salgono ai lati fino all'altezza delle spalle.
  {
    id: 'alzate-laterali',
    fasi: ['Alza', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza le spalle e le rende più stabili e larghe, utile per alzare le braccia di lato o prendere qualcosa su uno scaffale.',
    voce: 'Ora le alzate laterali. Prendi due manubri leggeri, mettiti in piedi e lasciali lungo i fianchi. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 28, pitch: 8 },
    muscoli: ['deltoidi laterali'],
    fermi: ['piedi', 'bacino'],
    attrezzi: [
      { tipo: 'manubrio', id: 'manubri', presa: 'mani' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, 0],
        busto: 0,
        braccia: { omero: [0.12, -1, 0], avambraccio: [0.1, -1, 0.15], presa: [0, 0, 1] },
        gambe: { caviglia: [11, 9, 0], ginocchio: [0.05, 0, 1] },
      },
      { t: 0.5, braccia: { omero: [0.8, -0.6, 0.02], avambraccio: [0.75, -0.55, 0.3] } },
      { t: 1, braccia: { omero: [1, 0.05, 0.02], avambraccio: [0.95, -0.15, 0.3] } },
    ],
    parti: [
      { chiave: 'manubri', nome: 'Manubri', cosa: 'Leggeri, uno per mano, lungo i fianchi.', punto: { attrezzo: 'manubri' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Leggermente piegati e mai bloccati.', punto: 'gomito' },
      { chiave: 'spalle', nome: 'Spalle', cosa: 'Basse e rilassate, lontane dalle orecchie.', punto: 'spalla' },
      { chiave: 'busto', nome: 'Busto', cosa: 'Fermo e dritto: niente slancio.', punto: 'addome', colonna: 'destra' },
    ],
  },

  // Alzate posteriori a busto flesso. Busto chinato e fermo con la schiena dritta; le braccia partono penzoloni e si aprono ai lati.
  {
    id: 'alzate-posteriori-busto-flesso',
    fasi: ['Apri', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza la parte posteriore delle spalle e la schiena alta, che ti aiutano a stare dritto invece che curvo in avanti.',
    voce: 'Ora le alzate posteriori a busto flesso. Prendi due manubri leggeri, piegati in avanti con la schiena dritta e lasciali pendere sotto di te. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 135, pitch: 14 },
    muscoli: ['deltoidi posteriori'],
    fermi: ['piedi', 'bacino'],
    attrezzi: [
      { tipo: 'manubrio', id: 'manubri', presa: 'mani' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 90, -22],
        busto: 62,
        testa: -15,
        braccia: { omero: [0.05, -1, 0.08], avambraccio: [0.04, -1, 0.12], presa: [0, 0, 1] },
        gambe: { caviglia: [11, 9, 0], ginocchio: [0.1, 0, 1] },
      },
      { t: 0.5, braccia: { omero: [0.8, -0.6, 0.02], avambraccio: [0.75, -0.55, 0.25] } },
      { t: 1, braccia: { omero: [1, 0.05, 0.02], avambraccio: [0.95, -0.15, 0.25] } },
    ],
    parti: [
      { chiave: 'manubri', nome: 'Manubri', cosa: 'Leggeri, pendono sotto le spalle.', punto: { attrezzo: 'manubri' } },
      { chiave: 'schiena', nome: 'Schiena', cosa: 'Dritta e ferma, mai inarcata.', punto: 'schiena' },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Appena piegati: salgono fino all\'altezza delle spalle.', punto: 'gomito' },
      { chiave: 'testa', nome: 'Testa', cosa: 'In linea con la schiena, sguardo a terra.', punto: 'testa' },
    ],
  },

  // Curl con manubri. Gomiti fermi ai fianchi (omero che non cambia): ruota solo l'avambraccio, passando per l'orizzontale.
  {
    id: 'curl-con-manubri',
    fasi: ['Piega', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza i muscoli davanti al braccio, che usi ogni volta che sollevi una borsa o porti qualcosa verso di te.',
    voce: 'Ora il curl con manubri. Prendi due manubri, mettiti in piedi con i gomiti vicini al busto e i palmi in avanti. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 40, pitch: 8 },
    muscoli: ['bicipiti'],
    fermi: ['piedi', 'bacino', 'gomiti'],
    attrezzi: [
      { tipo: 'manubrio', id: 'manubri', presa: 'mani' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, 0],
        busto: 0,
        braccia: { omero: [0.08, -1, -0.04], avambraccio: [0.06, -1, 0.1], presa: [1, 0, 0] },
        gambe: { caviglia: [11, 9, 0], ginocchio: [0.05, 0, 1] },
      },
      { t: 0.5, braccia: { avambraccio: [0.04, 0, 1] } },
      { t: 1, braccia: { avambraccio: [0.05, 0.93, 0.35] } },
    ],
    parti: [
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Vicini al busto e fermi: si muove solo l\'avambraccio.', punto: 'gomito' },
      { chiave: 'manubri', nome: 'Manubri', cosa: 'Uno per mano, palmi in avanti.', punto: { attrezzo: 'manubri' } },
      { chiave: 'busto', nome: 'Busto', cosa: 'Dritto, senza dondolare per aiutarti.', punto: 'petto', colonna: 'destra' },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Alla larghezza dei fianchi, ben piantati.', punto: 'piede' },
    ],
  },
];
