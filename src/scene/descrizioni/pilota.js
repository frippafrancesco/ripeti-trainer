// Descrizioni delle scene: i quattro esercizi pilota, uno per famiglia.
// Servono anche da esempio: ognuno usa un modo diverso di descrivere il corpo e gli attrezzi.
// Formato, attrezzi, coordinate e controlli: LEGGIMI.md in questa cartella.

export const PILOTA = [
  // In piedi con pesi liberi. Braccia «a direzioni» (pendono), gambe «a punto» (caviglie ferme a terra).
  {
    id: 'stacco-rumeno-con-manubri',
    fasi: ['Scendi piano', 'Risali'],
    miniatura: 0.85,
    perche: 'Rinforza glutei e muscoli dietro le cosce e insegna a piegarti dalle anche con la schiena dritta, come quando sollevi qualcosa da terra.',
    voce: 'Ora lo stacco rumeno con manubri. Prendi due manubri leggeri e mettiti in piedi, piedi alla larghezza dei fianchi. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 104, pitch: 10 },
    muscoli: ['femorali', 'glutei'],
    fermi: ['piedi'],
    attrezzi: [
      { tipo: 'manubrio', id: 'manubri', presa: 'mani' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 93.5, -1],
        busto: 3,
        braccia: { omero: [-0.12, -1, 0.24], avambraccio: [-0.1, -1, 0.24] },
        gambe: { caviglia: [10, 9, 0] },
      },
      {
        t: 1,
        bacino: [0, 91, -19],
        busto: 58,
        braccia: { omero: [-0.1, -1, 0.02], avambraccio: [-0.08, -1, 0.02] },
      },
    ],
    parti: [
      { chiave: 'manubri', nome: 'Manubri', cosa: 'Due leggeri: scorrono vicini alle gambe.', punto: { attrezzo: 'manubri' } },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'Alla larghezza dei fianchi, ben piantati.', punto: 'piede' },
      { chiave: 'ginocchia', nome: 'Ginocchia', cosa: 'Appena piegate, ferme così per tutta la serie.', punto: 'ginocchio' },
      { chiave: 'anche', nome: 'Anche', cosa: 'Spingile indietro: il movimento parte da lì.', punto: 'glutei' },
      { chiave: 'schiena', nome: 'Schiena', cosa: 'Dritta dalla testa al bacino, mai arrotondata.', punto: 'schiena' },
    ],
  },

  // A terra con le spalle sulla panca. Il punto fermo del corpo sono le «spalle» (appoggiate al bordo),
  // le mani seguono il busto ({ busto: … }) e il manubrio sta fra le mani, di traverso sul bacino.
  {
    id: 'hip-thrust',
    fasi: ['Spingi', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza i glutei, che ti aiutano a salire le scale, a correre e a tenere dritto il bacino.',
    voce: 'Ora l\'hip thrust. Appoggia le scapole sul bordo di una panca e tieni il manubrio sul bacino. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 66, pitch: 14 },
    muscoli: ['glutei'],
    fermi: ['piedi'],
    attrezzi: [
      { tipo: 'panca', id: 'panca', centro: [0, -14], lungo: 'x' },
      { tipo: 'manubrio', id: 'manubrio', presa: 'tra-le-mani', asse: [1, 0, 0] },
    ],
    pose: [
      {
        t: 0,
        spalle: [0, 57.3, 0.9],
        busto: -52,
        testa: 12,
        braccia: { mano: { busto: [3.6, 4, 17.5] }, gomito: [0.7, -0.6, 0.3], presa: [1, 0, 0] },
        gambe: { caviglia: [13, 9, 76], ginocchio: [0.06, 1, 0.3] },
      },
      { t: 0.5, spalle: [0, 57.4, -3.2], busto: -70, testa: 18 },
      { t: 1, spalle: [0, 56.2, -7.1], busto: -88, testa: 24 },
    ],
    parti: [
      { chiave: 'panca', nome: 'Panca', cosa: 'Il bordo appena sotto le scapole, panca ben ferma.', punto: { attrezzo: 'panca' } },
      { chiave: 'manubrio', nome: 'Manubrio', cosa: 'Di traverso sul bacino, tenuto con le due mani.', punto: { attrezzo: 'manubrio' } },
      { chiave: 'piedi', nome: 'Piedi', cosa: 'A terra, alla larghezza dei fianchi; in alto le tibie sono verticali.', punto: 'piede' },
      { chiave: 'bacino', nome: 'Bacino', cosa: 'Sali finché busto e cosce sono in linea, non oltre.', punto: 'anca', colonna: 'destra' },
      { chiave: 'testa', nome: 'Testa', cosa: 'Mento verso il petto, sguardo avanti.', punto: 'sguardo' },
    ],
  },

  // Macchina da seduti. Cosce e tibie «a direzioni» (la coscia resta ferma, la tibia gira attorno al ginocchio);
  // il rullo segue le tibie e la sua leva gira attorno al perno allineato alle ginocchia.
  {
    id: 'leg-extension',
    fasi: ['Distendi', 'Torna piano'],
    miniatura: 0.85,
    perche: 'Rinforza i muscoli davanti alla coscia, che sostengono il ginocchio quando cammini, sali le scale o ti alzi da una sedia.',
    voce: 'Ora la leg extension. Regola lo schienale, metti il cuscino sulle caviglie e scegli un peso leggero. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 62, pitch: 14 },
    muscoli: ['quadricipiti'],
    fermi: ['bacino', 'ginocchia'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 53.5, 12], profondita: 48, schienale: { angolo: 'auto', altezza: 60 } },
      { tipo: 'cuscinetto', id: 'rullo', segue: 'tibie-davanti', perno: 'ginocchia', lato: 'destro', raggio: 5.5 },
      { tipo: 'pacco-pesi', id: 'pacco', base: [0, -50], segue: 'caviglie', rapporto: 0.4, altezza: 150 },
      { tipo: 'tubo', da: [-27, 56, 0], a: [-27, 56, 18], raggio: 1.9, materiale: 'impugnatura' },
      { tipo: 'tubo', da: [27, 56, 0], a: [27, 56, 18], raggio: 1.9, materiale: 'impugnatura' },
      { tipo: 'tubo', da: [-27, 3, 9], a: [-27, 56, 9], raggio: 2.2 },
      { tipo: 'tubo', da: [27, 3, 9], a: [27, 56, 9], raggio: 2.2 },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 64, 0],
        busto: -10,
        braccia: { mano: [27, 56, 9], gomito: [0.3, -0.3, -1], presa: [0, 0, 1] },
        gambe: { coscia: [0.03, -0.05, 1], tibia: [0, -1, -0.12], piede: 'libero' },
      },
      { t: 1, gambe: { tibia: [0, -0.04, 1] } },
    ],
    parti: [
      { chiave: 'schienale', nome: 'Schienale', cosa: 'Schiena ben appoggiata per tutta la serie.', punto: { attrezzo: 'sedile', parte: 'schienale' } },
      { chiave: 'perno', nome: 'Perno', cosa: 'Regola lo schienale finché il perno è all\'altezza del ginocchio.', punto: { attrezzo: 'rullo', parte: 'perno' }, colonna: 'destra' },
      { chiave: 'rullo', nome: 'Cuscino', cosa: 'Sulle caviglie, davanti alle tibie.', punto: { attrezzo: 'rullo' } },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'pacco', parte: 'perno' } },
      { chiave: 'maniglie', nome: 'Maniglie', cosa: 'Tienile per restare seduto fermo.', punto: { corpo: 'mano' } },
    ],
  },

  // Cavo da seduti. Mani «a punto» nel mondo (la maniglia a triangolo segue le mani), gomiti che vanno indietro;
  // piedi contro la pedana (la pianta guarda in avanti), il cavo parte dalla carrucola bassa tra i piedi.
  {
    id: 'pulley-basso',
    fasi: ['Tira', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza la schiena e aiuta a tenere le spalle indietro, al contrario della postura curva di chi sta molto seduto.',
    voce: 'Ora il pulley basso. Siediti con i piedi sugli appoggi e prendi la maniglia a triangolo. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 66, pitch: 12 },
    muscoli: ['dorsali'],
    fermi: ['piedi', 'bacino'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 44.5, 4], profondita: 44, larghezza: 34 },
      { tipo: 'tubo', da: [0, 3, -18], a: [0, 3, 130] },
      { tipo: 'pedana', id: 'pedana', segue: 'piedi', fisso: true, larghezza: 50, altezza: 34 },
      { tipo: 'cavo', id: 'cavo', carrucola: [0, 40, 95], torre: [0, 126], altezza: 150, maniglia: 'triangolo' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 55, 0],
        busto: 5,
        braccia: { mano: [5, 72, 52], gomito: [0.25, -0.3, -1], presa: [0, 1, 0.3] },
        gambe: { caviglia: [12, 40, 82], ginocchio: [0.2, 1, 0], punta: [0, 1, 0.25], suola: [0, -0.25, 1] },
      },
      { t: 1, busto: 0, braccia: { mano: [5, 76, 18] } },
    ],
    parti: [
      { chiave: 'sedile', nome: 'Sedile', cosa: 'Siediti con la schiena dritta, senza dondolare.', punto: { attrezzo: 'sedile' } },
      { chiave: 'pedana', nome: 'Appoggi', cosa: 'Piedi ben puntati, ginocchia appena piegate.', punto: { attrezzo: 'pedana' } },
      { chiave: 'maniglia', nome: 'Maniglia', cosa: 'A triangolo, con i palmi che si guardano.', punto: { attrezzo: 'cavo', parte: 'maniglia' } },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'cavo', parte: 'perno' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'Vicini al busto: portali indietro.', punto: 'gomito' },
      { chiave: 'scapole', nome: 'Scapole', cosa: 'Avvicinale alla fine della tirata.', punto: 'scapole' },
    ],
  },
];
