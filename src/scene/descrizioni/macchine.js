// Descrizioni delle scene: esercizi alle macchine.
// Formato, attrezzi, coordinate e controlli: LEGGIMI.md in questa cartella. Esempi completi: pilota.js.
// Si scrive solo qui dentro: un oggetto per esercizio nell'elenco qui sotto.

export const MACCHINE = [
  // Leg press: schienale reclinato, pedana che segue i piedi, binari corti per non rimpicciolire la figura.
  {
    id: 'leg-press',
    fasi: ['Scendi piano', 'Spingi'],
    miniatura: 0.2,
    perche: 'Rinforza le cosce e i glutei, che ti servono per alzarti da una sedia e salire le scale.',
    voce: 'Ora la leg press. Siediti con la schiena e il bacino ben appoggiati e metti i piedi sulla pedana, alla larghezza delle spalle. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 70, pitch: 12 },
    muscoli: ['quadricipiti', 'glutei'],
    fermi: ['bacino'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 40, 2], profondita: 44, schienale: { angolo: 'auto', altezza: 62 } },
      { tipo: 'pedana', id: 'pedana', segue: 'piedi', larghezza: 60, altezza: 46 },
      { tipo: 'tubo', da: [24, 30, 20], a: [24, 110, 86] },
      { tipo: 'tubo', da: [-24, 30, 20], a: [-24, 110, 86] },
      { tipo: 'tubo', da: [24, 0, 20], a: [24, 30, 20] },
      { tipo: 'tubo', da: [-24, 0, 20], a: [-24, 30, 20] },
      { tipo: 'tubo', da: [24, 52, 10], a: [24, 52, 24], raggio: 1.8, materiale: 'impugnatura' },
      { tipo: 'tubo', da: [-24, 52, 10], a: [-24, 52, 24], raggio: 1.8, materiale: 'impugnatura' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 50, 0],
        busto: -45,
        braccia: { mano: [24, 52, 17], gomito: [0.3, -0.3, -1], presa: [0, 0, 1] },
        gambe: { caviglia: [13, 108, 64], punta: [0, 0.7, -0.7], suola: [0, 0.7, 0.7] },
      },
      { t: 1, gambe: { caviglia: [13, 88, 38] } },
    ],
    parti: [
      { chiave: 'schienale', nome: 'Schiena', cosa: 'Ben appoggiata allo schienale per tutta la serie.', punto: { attrezzo: 'sedile', parte: 'schienale' } },
      { chiave: 'pedana', nome: 'Pedana', cosa: 'Piedi alla larghezza delle spalle, appoggiati per intero.', punto: { attrezzo: 'pedana' } },
      { chiave: 'ginocchia', nome: 'Ginocchia', cosa: 'In alto restano appena piegate, mai bloccate.', punto: 'ginocchio' },
      { chiave: 'bacino', nome: 'Bacino', cosa: 'Resta sul sedile anche quando scendi.', punto: 'bacino' },
    ],
  },

  // Leg curl seduto: come la leg extension, ma il rullo sta dietro le caviglie e un secondo cuscino blocca le cosce.
  {
    id: 'leg-curl-seduto',
    fasi: ['Piega', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza i muscoli dietro le cosce, che aiutano a tenere stabile il ginocchio quando cammini e corri.',
    voce: 'Ora il leg curl da seduti. Siediti con la schiena appoggiata e il cuscino sopra le caviglie. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 62, pitch: 14 },
    muscoli: ['femorali'],
    fermi: ['bacino', 'ginocchia'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 53.5, 12], profondita: 48, schienale: { angolo: 'auto', altezza: 60 } },
      { tipo: 'cuscinetto', id: 'rullo', segue: 'tibie-dietro', perno: 'ginocchia', lato: 'destro', raggio: 5.5 },
      { tipo: 'cuscinetto', id: 'fermo', segue: 'cosce-sopra', fisso: true, raggio: 5.5 },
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
        gambe: { coscia: [0.03, 0.02, 1], tibia: [0, -0.04, 1], piede: 'libero' },
      },
      { t: 1, gambe: { tibia: [0, -1, -0.12] } },
    ],
    parti: [
      { chiave: 'schienale', nome: 'Schienale', cosa: 'Schiena ben appoggiata per tutta la serie.', punto: { attrezzo: 'sedile', parte: 'schienale' } },
      { chiave: 'fermo', nome: 'Fermo cosce', cosa: 'Abbassalo sopra le cosce, così restano ferme.', punto: { attrezzo: 'fermo' } },
      { chiave: 'rullo', nome: 'Cuscino', cosa: 'Sopra le caviglie, dietro le tibie.', punto: { attrezzo: 'rullo' } },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'pacco', parte: 'perno' } },
    ],
  },

  // Abduzioni: da seduti con i cuscini fuori dalle ginocchia; le cosce si aprono, visto da davanti.
  {
    id: 'abduzioni-alla-macchina',
    fasi: ['Apri', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza i glutei e i muscoli ai lati dell\'anca, che ti tengono stabile quando cammini e stai su una gamba sola.',
    voce: 'Ora le abduzioni alla macchina. Siediti con la schiena appoggiata e i cuscini all\'esterno delle ginocchia. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 30, pitch: 8, distanza: 800 },
    muscoli: ['glutei'],
    fermi: ['bacino'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 48.5, 4], profondita: 44, schienale: { angolo: 'auto', altezza: 60 } },
      { tipo: 'cuscinetto', id: 'cuscini', segue: 'ginocchia-fuori', raggio: 5.5 },
      { tipo: 'tubo', da: [-30, 57, 0], a: [-30, 57, 22], raggio: 1.9, materiale: 'impugnatura' },
      { tipo: 'tubo', da: [30, 57, 0], a: [30, 57, 22], raggio: 1.9, materiale: 'impugnatura' },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 59, 0],
        busto: -8,
        braccia: { mano: [30, 57, 12], gomito: [0.3, -0.3, -1], presa: [0, 0, 1] },
        gambe: { coscia: [0.15, 0, 1], tibia: [0, -1, -0.05], piede: 'libero' },
      },
      { t: 1, gambe: { coscia: [0.75, 0, 1], tibia: [0.2, -1, -0.05] } },
    ],
    parti: [
      { chiave: 'schienale', nome: 'Schienale', cosa: 'Schiena ben appoggiata, bacino fermo sul sedile.', punto: { attrezzo: 'sedile', parte: 'schienale' } },
      { chiave: 'cuscini', nome: 'Cuscini', cosa: 'All\'esterno delle ginocchia: spingi verso fuori.', punto: { attrezzo: 'cuscini' } },
      { chiave: 'glutei', nome: 'Glutei', cosa: 'Sono loro che lavorano: senti la spinta di lato.', punto: { corpo: 'glutei', lato: 'lontano', sposta: [0, -6, 0] } },
      { chiave: 'bacino', nome: 'Bacino', cosa: 'Non ruotarlo e non spingere con il busto.', punto: 'bacino' },
    ],
  },

  // Chest press: maniglie a leva con il perno dietro le mani, pacco pesi che sale quando spingi. Di profilo.
  {
    id: 'chest-press-alla-macchina',
    fasi: ['Spingi', 'Torna piano'],
    miniatura: 0.1,
    perche: 'Rinforza il petto e le braccia, che ti servono per spingere una porta pesante o rialzarti da terra.',
    voce: 'Ora la chest press alla macchina. Regola il sedile in modo che le impugnature siano all\'altezza del petto e appoggia la schiena. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 78, pitch: 10 },
    muscoli: ['pettorali'],
    fermi: ['bacino', 'piedi'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 44.5, 2], profondita: 44, schienale: { angolo: 'auto', altezza: 62 } },
      { tipo: 'maniglie', id: 'maniglie', perno: [30, 99, -12] },
      { tipo: 'pacco-pesi', id: 'pacco', base: [0, -50], segue: 'mani', rapporto: 0.4, altezza: 150 },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 55, 0],
        busto: -3,
        braccia: { mano: [22, 99, 52], gomito: [0.3, -0.3, -1], presa: [0, 0, 1] },
        gambe: { caviglia: [16, 9, 28], ginocchio: [0.1, 1, 0.3] },
      },
      { t: 1, braccia: { mano: [26, 99, 20], gomito: [0.8, -0.2, -1] } },
    ],
    parti: [
      { chiave: 'sedile', nome: 'Sedile', cosa: 'Alzalo finché le impugnature sono all\'altezza del petto.', punto: { attrezzo: 'sedile', parte: 'piano' } },
      { chiave: 'schienale', nome: 'Schiena', cosa: 'Sempre appoggiata, spalle basse.', punto: { attrezzo: 'sedile', parte: 'schienale' } },
      { chiave: 'maniglie', nome: 'Impugnature', cosa: 'All\'altezza del petto, polsi dritti.', punto: { attrezzo: 'maniglie', parte: 'maniglia' } },
      { chiave: 'pacco', nome: 'Pacco pesi', cosa: 'Scegli un peso leggero per cominciare.', punto: { attrezzo: 'pacco', parte: 'perno' } },
    ],
  },

  // Shoulder press: spinta verso l'alto da seduti, maniglie con il perno dietro e sopra le mani.
  {
    id: 'shoulder-press-alla-macchina',
    fasi: ['Spingi', 'Torna piano'],
    miniatura: 0.1,
    perche: 'Rinforza le spalle e le braccia, che ti aiutano a mettere un oggetto su uno scaffale alto.',
    voce: 'Ora la shoulder press alla macchina. Regola il sedile in modo che le impugnature siano all\'altezza delle spalle e appoggia la schiena. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 50, pitch: 10 },
    muscoli: ['deltoidi anteriori'],
    fermi: ['bacino', 'piedi'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 44.5, 2], profondita: 44, schienale: { angolo: 'auto', altezza: 70 } },
      { tipo: 'maniglie', id: 'maniglie', perno: [30, 118, -24] },
      { tipo: 'pacco-pesi', id: 'pacco', base: [0, -55], segue: 'mani', rapporto: 0.4, altezza: 150 },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 55, 0],
        busto: -3,
        braccia: { mano: [22, 154, 6], gomito: [0.4, -0.2, -1], presa: [0, 0, 1] },
        gambe: { caviglia: [16, 9, 28], ginocchio: [0.1, 1, 0.3] },
      },
      { t: 1, braccia: { mano: [28, 106, 8], gomito: [0.8, -0.2, -0.5] } },
    ],
    parti: [
      { chiave: 'sedile', nome: 'Sedile', cosa: 'Alzalo finché le impugnature sono all\'altezza delle spalle.', punto: { attrezzo: 'sedile', parte: 'piano' } },
      { chiave: 'schienale', nome: 'Schiena', cosa: 'Appoggiata: non inarcarla mentre spingi.', punto: { attrezzo: 'sedile', parte: 'schienale' } },
      { chiave: 'maniglie', nome: 'Impugnature', cosa: 'Spingi dritto verso l\'alto.', punto: { attrezzo: 'maniglie', parte: 'maniglia' } },
      { chiave: 'gomiti', nome: 'Gomiti', cosa: 'In alto restano appena piegati, mai bloccati.', punto: 'gomito' },
    ],
  },

  // Rematore alla macchina: petto sul supporto, le maniglie si tirano verso di sé.
  {
    id: 'rematore-alla-macchina',
    fasi: ['Tira', 'Torna piano'],
    miniatura: 1,
    perche: 'Rinforza la schiena e porta le spalle indietro: aiuta a stare più dritti dopo ore seduti.',
    voce: 'Ora il rematore alla macchina. Regola il sedile e appoggia il petto sul supporto, poi prendi le impugnature. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 82, pitch: 10 },
    muscoli: ['dorsali'],
    fermi: ['bacino', 'piedi'],
    attrezzi: [
      { tipo: 'sedile', id: 'sedile', piano: [0, 44.5, 2], profondita: 44 },
      { tipo: 'cuscinetto', id: 'petto', segue: 'petto-davanti', fisso: true, raggio: 7 },
      { tipo: 'maniglie', id: 'maniglie', perno: [30, 88, 46] },
      { tipo: 'pacco-pesi', id: 'pacco', base: [0, 66], segue: 'mani', rapporto: 0.4, altezza: 150 },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 55, 0],
        busto: 8,
        braccia: { mano: [24, 92, 58], gomito: [0.2, -0.5, 0.2], presa: [0, 0, 1] },
        gambe: { caviglia: [16, 9, 28], ginocchio: [0.1, 1, 0.3] },
      },
      { t: 1, braccia: { mano: [24, 88, 22], gomito: [0.4, -0.6, -1] } },
    ],
    parti: [
      { chiave: 'sedile', nome: 'Sedile', cosa: 'Regolalo così che il petto stia sul supporto.', punto: { attrezzo: 'sedile', parte: 'piano' } },
      { chiave: 'petto', nome: 'Supporto', cosa: 'Il petto resta appoggiato per tutta la serie.', punto: { attrezzo: 'petto' } },
      { chiave: 'maniglie', nome: 'Impugnature', cosa: 'Tira verso di te, polsi dritti.', punto: { attrezzo: 'maniglie', parte: 'maniglia' } },
      { chiave: 'scapole', nome: 'Scapole', cosa: 'Avvicinale alla fine della tirata.', punto: 'scapole' },
    ],
  },

  // Calf raise in piedi alla macchina: spalle sotto i cuscini, avampiede sul gradino, talloni che salgono.
  {
    id: 'calf-raise-in-piedi-alla-macchina',
    fasi: ['Sali', 'Scendi piano'],
    miniatura: 1,
    perche: 'Rinforza i polpacci, che ti spingono a ogni passo e quando sali le scale.',
    voce: 'Ora il calf raise in piedi alla macchina. Metti le spalle sotto i cuscini e l\'avampiede sulla pedana. Quando sei pronto, tocca Inizia la serie.',
    camera: { yaw: 80, pitch: 8 },
    muscoli: ['polpacci'],
    fermi: ['piedi'],
    attrezzi: [
      { tipo: 'blocco', id: 'gradino', centro: [0, 4, 14], misure: [50, 8, 26] },
      { tipo: 'cuscinetto', id: 'spalle', segue: 'spalle-sopra', fisso: false, raggio: 6 },
      { tipo: 'tubo', da: [24, 0, -28], a: [24, 150, -28] },
      { tipo: 'tubo', da: [-24, 0, -28], a: [-24, 150, -28] },
      { tipo: 'tubo', da: [24, 150, -28], a: [24, 150, -6] },
      { tipo: 'tubo', da: [-24, 150, -28], a: [-24, 150, -6] },
      { tipo: 'tubo', da: [30, 126, 4], a: [30, 126, 22], raggio: 1.8, materiale: 'impugnatura' },
      { tipo: 'tubo', da: [-30, 126, 4], a: [-30, 126, 22], raggio: 1.8, materiale: 'impugnatura' },
      { tipo: 'blocco', id: 'base', centro: [0, 2, -28], misure: [60, 4, 40] },
    ],
    pose: [
      {
        t: 0,
        bacino: [0, 101.5, 0],
        busto: 0,
        braccia: { mano: [30, 126, 14], gomito: [0.5, -0.3, -1], presa: [0, 0, 1] },
        gambe: { caviglia: [13, 17, 0], ginocchio: [0, 0, 1] },
      },
      { t: 1, bacino: [0, 108.5, 5], gambe: { caviglia: [13, 17, 0], tallone: 35 } },
    ],
    parti: [
      { chiave: 'cuscini', nome: 'Cuscini', cosa: 'Sulle spalle, a metà altezza: regola l\'altezza.', punto: { attrezzo: 'spalle' } },
      { chiave: 'gradino', nome: 'Pedana', cosa: 'Solo l\'avampiede sul bordo, i talloni nel vuoto.', punto: { attrezzo: 'gradino' } },
      { chiave: 'ginocchia', nome: 'Ginocchia', cosa: 'Restano quasi tese: non piegarle per salire.', punto: 'ginocchio' },
      { chiave: 'tallone', nome: 'Talloni', cosa: 'Sali il più possibile, poi scendi piano.', punto: 'tallone' },
    ],
  },
];
