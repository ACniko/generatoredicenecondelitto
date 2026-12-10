export interface Setting {
  id: string;
  pattern: RegExp;
  title: string;
  phrase: string;
  victim: string;
  event: string;
  atmosphere: string;
  communal: string;
  scene: string;
  archive: string;
  meeting: string;
  disclosure: string;
  abuse: string;
  benefit: string;
  trace: string;
  traceContext: string;
  exhibit: string;
  roles: string[];
}

export const settings: Setting[] = [
  {
    id: 'villa', pattern: /villa|maniero|castello|tenuta/iu, title: 'Gli ospiti della serra',
    phrase: 'in una villa storica', victim: 'Andrea Valenti', event: 'la riapertura di una dimora alla cittadinanza',
    atmosphere: 'Nel salone hanno già tolto i teli dai mobili. Sul tavolo lungo si accumulano i cartellini con i nomi delle famiglie che hanno finanziato il restauro.',
    communal: 'il salone delle vetrate', scene: 'il vestibolo della serra', archive: 'lo studio del notaio', meeting: 'la galleria dei ritratti',
    disclosure: 'il rendiconto del restauro', abuse: 'il ritiro della garanzia a copertura di un appalto già pagato',
    benefit: 'incassare il saldo dell’appalto prima che la fondazione potesse sospenderlo',
    trace: 'un fermaglio di ottone con inciso un cognome', traceContext: 'la raccolta di accessori dismessi per la mostra degli abiti di famiglia',
    exhibit: 'il quaderno delle donazioni',
    roles: ['responsabile dell’allestimento', 'fotografo della dimora', 'referente delle famiglie', 'archivista dei lavori', 'custode della proprietà', 'assistente del notaio', 'restauratore dei ritratti', 'cronista di paese', 'delegato dei volontari', 'direttore delle visite', 'addetto alle vetrate', 'responsabile delle prenotazioni'],
  },
  {
    id: 'teatro', pattern: /teatro|hollywood|red carpet|cinema|spettacolo/iu, title: 'Il terzo campanello',
    phrase: 'in un teatro storico', victim: 'Roberto Amati', event: 'la prima rappresentazione dopo mesi di prove',
    atmosphere: 'Il pubblico interpreta il primo campanello come un richiamo ai posti. Dalle quinte arriva ancora un accordo isolato, suonato per capire se la sala è pronta.',
    communal: 'la platea', scene: 'il fondo delle quinte', archive: 'il camerino di produzione', meeting: 'la sala prove',
    disclosure: 'la rettifica dei contratti di tournée', abuse: 'l’incasso di compensi per repliche che la compagnia non ha mai fatto',
    benefit: 'conservare i compensi e la commissione sull’accordo per la tournée',
    trace: 'un guanto da scena con iniziali ricamate', traceContext: 'la raccolta dei costumi riparati per la prova generale',
    exhibit: 'la scaletta delle chiamate',
    roles: ['direttore di scena', 'fotografo di compagnia', 'referente degli abbonati', 'archivista del teatro', 'custode del palcoscenico', 'assistente di produzione', 'responsabile dei costumi', 'critico teatrale', 'delegato delle maestranze', 'direttore musicale', 'addetto alle luci', 'responsabile della biglietteria'],
  },
  {
    id: 'museo', pattern: /muse[oa]|mostra|galleria|pinacoteca|collezione/iu, title: 'Un’opera in deposito',
    phrase: 'in un museo durante una visita riservata', victim: 'Paolo Orsini', event: 'la presentazione privata di una collezione appena acquisita',
    atmosphere: 'Accanto a una teca è rimasto solo il cartoncino con il titolo dell’opera. Gli ospiti si chiedono se l’assenza faccia già parte della visita.',
    communal: 'la sala delle teche', scene: 'l’anticamera del deposito', archive: 'l’ufficio delle acquisizioni', meeting: 'la sala didattica',
    disclosure: 'il verbale di provenienza della collezione', abuse: 'la sostituzione di un’autorizzazione al prestito con un consenso alla vendita',
    benefit: 'riscuotere la commissione della vendita prima che il museo ne annullasse l’autorizzazione',
    trace: 'una fascetta numerata con il nome del consegnatario', traceContext: 'la raccolta degli imballaggi già riutilizzati nella dimostrazione per gli ospiti',
    exhibit: 'il libro delle movimentazioni',
    roles: ['curatore della collezione', 'fotografo delle opere', 'referente dei prestatori', 'archivista delle acquisizioni', 'custode delle sale', 'assistente del deposito', 'restauratore della collezione', 'cronista culturale', 'delegato dell’associazione amici', 'responsabile della mediazione', 'addetto alle teche', 'responsabile delle visite'],
  },
  {
    id: 'treno', pattern: /treno|ferroviari[oa]|orient express|locomotiva/iu, title: 'Libretto di corsa',
    phrase: 'a bordo di un treno notturno', victim: 'Lorenzo Guidi', event: 'la corsa inaugurale di una linea riservata ai viaggi storici',
    atmosphere: 'La pioggia batte sui vetri della carrozza ristorante. Prima del tratto in galleria il personale ha promesso agli invitati qualche parola sulla ferrovia che stanno attraversando.',
    communal: 'la carrozza ristorante', scene: 'il vestibolo del bagagliaio', archive: 'il compartimento di servizio', meeting: 'la carrozza salotto',
    disclosure: 'il verbale di consegna delle carrozze', abuse: 'l’approvazione di un collaudo mai eseguito nelle date dichiarate',
    benefit: 'sbloccare il pagamento della propria quota nel consorzio prima che il collaudo fosse annullato',
    trace: 'un cartellino bagagli con nome e posto', traceContext: 'la raccolta dei cartellini di una corsa dimostrativa già conclusa',
    exhibit: 'il libretto delle carrozze',
    roles: ['responsabile della corsa', 'fotografo ferroviario', 'referente del gruppo ospiti', 'archivista della linea', 'addetto alle carrozze', 'assistente di bordo', 'restauratore degli interni', 'cronista di viaggio', 'delegato del consorzio', 'direttore di carrozza', 'addetto agli annunci', 'responsabile delle cuccette'],
  },
  {
    id: 'spazio', pattern: /spazi[oa]le|spazio|astronave|orbit|luna|marte|cosmo/iu, title: 'Finestre in orbita',
    phrase: 'in una stazione spaziale', victim: 'Emilio Sarti', event: 'il passaggio di consegne tra due equipaggi',
    atmosphere: 'Le luci del modulo comune si abbassano per il passaggio sul lato in ombra. Sul pannello degli equipaggi i nomi di chi si appresta a partire sono già affiancati a quelli di chi subentra.',
    communal: 'il modulo comune', scene: 'il raccordo del modulo scientifico', archive: 'la postazione delle consegne', meeting: 'l’osservatorio',
    disclosure: 'il rapporto sui campioni di missione', abuse: 'la sostituzione del vero contraente nei documenti di consegna dei campioni',
    benefit: 'ottenere il credito esclusivo del progetto prima della trasmissione del rapporto al controllo missione',
    trace: 'un’etichetta con nome, turno e numero di cabina', traceContext: 'la raccolta delle confezioni di esercitazione del turno precedente',
    exhibit: 'il registro delle consegne di modulo',
    roles: ['coordinatore del cambio equipaggio', 'documentarista di missione', 'referente dell’equipaggio in arrivo', 'archivista della stazione', 'responsabile dei moduli', 'assistente alle consegne', 'tecnico degli strumenti', 'corrispondente della missione', 'delegato del programma scientifico', 'responsabile dell’osservatorio', 'addetto alle comunicazioni', 'responsabile degli alloggi'],
  },
  {
    id: 'ballo', pattern: /ballo|mascher|carnevale|palazzo|danza|galà|gala/iu, title: 'Dopo la quadriglia',
    phrase: 'in un palazzo allestito per un ballo in maschera', victim: 'Giorgio Pellegrini', event: 'un ballo di beneficenza con sorteggio a fine serata',
    atmosphere: 'Sul tavolo dei premi sono allineati i nastri delle contrade. Ogni ospite ha già firmato al banco con il proprio nome prima di indossare la maschera.',
    communal: 'la sala della quadriglia', scene: 'il passaggio dei musicisti', archive: 'il guardaroba degli organizzatori', meeting: 'la galleria del sorteggio',
    disclosure: 'il rendiconto delle offerte raccolte', abuse: 'l’addebito a una contrada di premi in realtà donati al ballo',
    benefit: 'trattenere la somma rimborsata come anticipo prima che il tesoriere bloccasse il pagamento',
    trace: 'un nastro di contrada con un nome sul retro', traceContext: 'la raccolta dei nastri esibiti nella prova della quadriglia',
    exhibit: 'il quaderno del sorteggio',
    roles: ['maestro della quadriglia', 'fotografo delle contrade', 'referente degli invitati', 'archivista delle donazioni', 'custode del palazzo', 'assistente al sorteggio', 'responsabile delle maschere', 'cronista cittadino', 'delegato delle contrade', 'direttore dei musicisti', 'addetto agli annunci', 'responsabile del guardaroba'],
  },
];

export function settingPhrase(setting: Setting, theme: string) {
  if (setting.id === 'villa' && /villa vittoriana/iu.test(theme)) return 'in una villa vittoriana';
  if (setting.id === 'villa' && /maniero|castello/iu.test(theme)) return 'in un antico maniero';
  if (setting.id === 'teatro' && /hollywood|red carpet/iu.test(theme)) return 'in un teatro di Hollywood';
  return setting.phrase;
}

export function atLocation(label: string) {
  return label.replace(/^il /u, 'nel ').replace(/^la /u, 'nella ').replace(/^lo /u, 'nello ').replace(/^l’/u, 'nell’');
}

function ofLocation(label: string) {
  return label.replace(/^il /u, 'del ').replace(/^la /u, 'della ').replace(/^lo /u, 'dello ').replace(/^l’/u, 'dell’');
}

interface StructureContext {
  setting: Setting;
  time: string;
}

interface Stage {
  id: string;
  title: string;
  observation: (context: StructureContext) => string;
  deduction: string;
  ask: string;
}

interface ProofStructure {
  id: string;
  incident: (context: StructureContext) => string;
  stages: [Stage, Stage, Stage];
  /** Rounds in which each of the first three innocent leads is ruled out. */
  leadOrder: [number, number, number];
  /** Later-stage evidence may also contradict opponents already ruled out earlier. */
  overlaps: [number, number, number];
}

export const proofStructures: ProofStructure[] = [
  {
    id: 'incontro-concordato',
    incident: ({ setting }) => `Un testimone ha udito ${setting.victim} confermare l’ora a chi lo ha aggredito. Nella stessa conversazione la vittima ha accettato il richiamo di parola previsto per l’appuntamento.`,
    leadOrder: [0, 1, 2], overlaps: [0, 0, 0],
    stages: [
      { id: 'convocazioni', title: 'Le convocazioni ritirate', observation: ({ time }) => `Il riscontro dei tagliandi conferma che la conversazione immediatamente precedente all’aggressione, alle ${time}, è stata l’appuntamento fissato dalla vittima. La distribuzione avveniva di persona. I nominativi di chi ha ricevuto una convocazione per quell’ora sono stati verificati sulle contromatrici firmate.`, deduction: 'Conserva i destinatari della convocazione per l’appuntamento.', ask: 'farti leggere la provenienza delle convocazioni' },
      { id: 'richiami', title: 'I richiami consegnati a voce', observation: ({ setting }) => `La deposizione resa subito dopo il fatto riporta il richiamo di parola pronunciato alla presenza di ${setting.victim} all’inizio della conversazione. La vittima aveva insegnato quel richiamo, a porte chiuse, a un gruppo di invitati prima dell’evento. Una seconda persona conferma chi era presente dall’inizio alla fine.`, deduction: 'Tra i convocati conserva chi aveva appreso il richiamo usato nell’incontro.', ask: 'confrontare convocazioni e presenze al colloquio riservato' },
      { id: 'contromatrici', title: 'La controfirma dell’appuntamento', observation: ({ setting }) => `La vittima ha avuto il tempo di staccare la ricevuta dell’incontro prima dell’aggressione. Nella ricevuta trovata ${atLocation(setting.scene)} è riprodotta la contromarca con cui l’altra persona si è presentata. Il registro conserva l’assegnazione individuale delle contromarche di quella serie, ritirate e mostrate personalmente alla vittima.`, deduction: 'Incrocia i nomi rimasti con i titolari della serie usata per l’incontro.', ask: 'spiegare come la contromarca ricollega il documento alla persona presente' },
    ],
  },
  {
    id: 'percorsi-incrociati',
    incident: ({ setting }) => `Un osservatore ha seguito senza perderla di vista la figura che si è separata da ${setting.victim} subito dopo l’aggressione, fino al primo passaggio fuori dalla scena.`,
    leadOrder: [1, 2, 0], overlaps: [0, 1, 2],
    stages: [
      { id: 'rilevazione-posizioni', title: 'La ricognizione delle postazioni', observation: ({ setting, time }) => `Il personale addetto alle postazioni ha ricostruito la posizione di ogni invitato al segnale delle ${time}. Dal luogo di alcuni c’è stato il tempo di raggiungere ${setting.scene}. Per gli altri gli osservatori attestano presenza continua in postazioni separate durante l’intero intervallo.`, deduction: 'Scarta chi era sotto osservazione in un’altra postazione per tutto l’intervallo.', ask: 'mettere le postazioni sulla pianta del davanti e del retro' },
      { id: 'passaggio-ritorno', title: 'Il passaggio di ritorno', observation: ({ setting }) => `La persona seguita dall’osservatore ha preso il passaggio verso ${setting.meeting}. Nel punto dove l’osservatore l’ha persa di vista un addetto stava spuntando chi attraversava in quella direzione. La lista è integrale per l’intervallo in cui quella persona è passata.`, deduction: 'Tra chi poteva raggiungere la scena conserva chi è passato dalla parte osservata.', ask: 'controllare in quale direzione è stata vista muoversi la figura' },
      { id: 'terminale-percorso', title: 'I due lati della paratia', observation: ({ setting }) => `Un secondo osservatore, orientato verso ${setting.scene}, ha visto la stessa figura imboccare il ramo sulla destra dopo il primo passaggio. I due osservatori hanno durante il riscontro confrontato la direzione e l’unico attraversamento tra loro. Il presidio all’uscita destra ha riconosciuto gli invitati che uscivano da quel ramo nello stesso intervallo.`, deduction: 'Verifica il ramo terminale percorso dalla figura nella sequenza dei due testimoni.', ask: 'accoppiare i due punti di osservazione facendo attenzione alla destra' },
    ],
  },
  {
    id: 'provenienza-documento',
    incident: ({ setting }) => `Due persone hanno visto chi ha aggredito ${setting.victim} riprendere un foglio portato all’incontro. Nei documenti ${ofLocation(setting.archive)} ne è rimasta una contromatrice.`,
    leadOrder: [2, 0, 1], overlaps: [0, 0, 1],
    stages: [
      { id: 'serie-dispense', title: 'Il lotto di carta', observation: ({ setting }) => `Un testimone aveva appena controllato il bordo del foglio poi riportato via: riporta i due margini a stampa usati in un unico lotto per ${setting.exhibit}. Le copie di quel lotto erano state date nominativamente in consultazione. Le ricevute consentono di ricostruire chi le aveva con sé e nessuna era stata restituita.`, deduction: 'Identifica chi aveva in consultazione le copie del lotto osservato.', ask: 'chiedere quali ricevute legano il lotto ai nomi' },
      { id: 'versione-corretta', title: 'Il foglio in doppia versione', observation: () => 'La persona che ha prestato il tavolo alla vittima ha letto ad alta voce la riga in testa al foglio, poco prima di vedere la persona che poi lo ha ripreso. Era la versione con il luogo corretto a mano. Il responsabile delle correzioni ha annotato i nomi accompagnati al tavolo per quella revisione e le copie spettanti a ciascuno.',
        deduction: 'Tieni fra i consultatori i destinatari della versione corretta a mano.', ask: 'ricostruire la differenza tra la copia originale e quella corretta' },
      { id: 'custodia-autografi', title: 'La consegna dei bordi gemelli', observation: ({ setting }) => `Il residuo rimasto ${atLocation(setting.scene)} combacia con il bordo delle matrici che il personale ha riservato alla consegna diretta. Il controllo finale comprende soltanto le firme di chi ha mostrato personalmente uno di quei fogli alla vittima e lo aveva ancora con sé durante l’intervallo.`, deduction: 'Verifica chi custodiva una copia con la matrice che combacia.', ask: 'spiegare che cosa prova il bordo gemello e chi ne aveva custodia' },
    ],
  },
  {
    id: 'messaggio-ricevuto',
    incident: ({ setting }) => `La persona che ha aggredito ${setting.victim} ha completato con la vittima uno scambio di messaggi di servizio. Una conversazione registrata ne conserva il richiamo conclusivo.`,
    leadOrder: [1, 0, 2], overlaps: [0, 0, 2],
    stages: [
      { id: 'destinatari-annuncio', title: 'Distribuzione del messaggio', observation: ({ setting }) => `Prima dell’incontro ${setting.victim} ha fatto distribuire a mano un messaggio con un invito a fermarsi. Il lettore dello scambio ha udito la figura ripetere una riga di quel messaggio appena prima dell’aggressione. La prima lista raccoglie le firme di chi ha ritirato di persona una copia riservata.`,
        deduction: 'Prendi in considerazione chi ha ricevuto per iscritto la riga citata.', ask: 'separare chi ha ricevuto il messaggio da chi ha solo sentito parlare dell’annuncio' },
      { id: 'risposte-autografe', title: 'Risposte dello stesso scambio', observation: () => 'L’aggressore ha concluso la conversazione rinviando alla propria risposta già consegnata. Durante il riscontro le risposte lasciate a mano sono state accostate alla registrazione. Il lettore ha riconosciuto un riferimento presente solo nelle risposte del secondo giro, consegnate personalmente dai firmatari.',
        deduction: 'Fra i destinatari tieni gli autori di una risposta del secondo giro.', ask: 'confrontare i destinatari con chi ha consegnato la risposta giusta' },
      { id: 'ricevute-lettura', title: 'Ricevuta del richiamo finale', observation: ({ time }) => `Prima della conversazione fisica, la frase finale era stata letta una sola volta, alle ${time}, in una parte riservata dello scambio. La lettura era a gruppi e l’addetto conosceva di vista tutti gli invitati. Ha riconosciuto le persone rimaste in ascolto fino alla parola ripetuta dall’aggressore sul posto.`,
        deduction: 'Applica al nucleo dei sospetti l’elenco dei presenti al richiamo finale.', ask: 'ricostruire perché la parola finale richiede la presenza alla lettura' },
    ],
  },
  {
    id: 'orari-incompatibili',
    incident: ({ setting }) => `Due interventi del personale, uditi da punti diversi, delimitano gli ultimi istanti di ${setting.victim}. Fuori da quell’intervallo la vittima era sotto osservazione e poi non fu toccata da altri invitati.`,
    leadOrder: [0, 2, 1], overlaps: [0, 1, 0],
    stages: [
      { id: 'orologio-corretto', title: 'La correzione dell’ora', observation: ({ setting, time }) => `L’ora sulla prima nota era quella dell’orologio ${ofLocation(setting.communal)}, avanti di due minuti. Confrontando quella nota con il segnale annotato alla fonte, il testimone fissa l’inizio dell’intervallo alle ${time}. Le presenze continuative confermate altrove in quell’intervallo lasciano libere solo le persone elencate qui.`,
        deduction: 'Usa l’ora della fonte e scarta gli alibi continui già confermati.', ask: 'annotare lo scarto fra l’orologio locale e la fonte' },
      { id: 'intervallo-spostamento', title: 'Un percorso a tempo misurato', observation: ({ setting }) => `La ricostruzione delle distanze è stata fatta sui passaggi effettivamente aperti. Il personale sa dove ciascun invitato ha firmato di persona subito prima del segnale. Dal momento di quella firma, solo le postazioni dei nominativi elencati permettevano di arrivare ${atLocation(setting.scene)} entro l’intervallo documentato.`,
        deduction: 'Verifica chi poteva arrivare in tempo dalla propria postazione iniziale.', ask: 'distinguere l’ultimo avvistamento dall’ora di partenza possibile' },
      { id: 'fine-intervallo', title: 'L’appello successivo', observation: ({ setting }) => `Al suono che chiude l’intervallo, la persona che ha aggredito la vittima era ancora nei pressi ${ofLocation(setting.scene)}. Allo stesso suono l’appello nominativo ${atLocation(setting.meeting)} rileva gli assenti. Chi ha risposto di persona era già troppo lontano per essere la figura confermata dall’osservatore.`,
        deduction: 'Verifica chi era assente all’appello che coincide con la fine dell’intervallo.', ask: 'far combaciare l’ora dell’appello con il secondo segnale' },
    ],
  },
  {
    id: 'traccia-materiale',
    incident: ({ setting }) => `Un frammento di rivestimento è rimasto nella mano di ${setting.victim}. Un testimone ha visto staccarsi il frammento da ciò che indossava la figura durante l’aggressione.`,
    leadOrder: [2, 1, 0], overlaps: [0, 2, 1],
    stages: [
      { id: 'fibra', title: 'Il tipo di rivestimento', observation: ({ setting }) => `Il campione recuperato ${atLocation(setting.scene)} ha una fodera a trama alternata. La produzione ha usato quella fodera solo in una parte della dotazione. Una ricognizione degli abiti effettivamente indossati, verificata con le persone che li consegnavano, permette di elencare chi portava quella trama.`,
        deduction: 'Parti da chi indossava la fodera da cui si è staccato il frammento.', ask: 'chiedere come si sa che il campione si è staccato durante l’aggressione' },
      { id: 'bordatura', title: 'Il bordo della fodera', observation: () => 'Sul bordo del frammento corre una cucitura di ritorno. È una variante riconoscibile anche su abiti con altre fodere. Chi ha preparato le dotazioni ha controllato le sostituzioni prima dell’inizio e ha consegnato i nominativi delle persone che portavano quella variante al momento del fatto.',
        deduction: 'Tra le fodere compatibili seleziona chi aveva anche la cucitura osservata.', ask: 'controllare perché la cucitura e la trama sono due riscontri distinti' },
      { id: 'rotture-recenti', title: 'Gli strappi appena comparsi', observation: () => 'Dopo l’aggressione il responsabile ha fotografato i soli strappi apparsi dopo il controllo delle dotazioni. Il frammento è compatibile soltanto con la posizione e la direzione degli strappi elencati. Il riscontro lega ogni fotografia alla persona che indossava quell’abito al momento del fatto.',
        deduction: 'Fra i sospetti rimasti cerca chi aveva anche uno strappo fresco nella direzione osservata.', ask: 'distinguere gli strappi comparsi dopo il controllo iniziale' },
    ],
  },
];

export const dossiers = [
  {
    item: 'la copia a matita dell’ordine dei lavori',
    secret: 'Hai dato per concluso un incarico mentre mancava ancora una firma. Hai conservato la copia a matita proprio perché mostra quella riga incompleta.',
    conflict: 'La vittima intendeva toglierti il coordinamento prima del prossimo appuntamento. Vuoi che venga riconosciuto il lavoro già fatto e temi che la firma mancante diventi il pretesto per cancellarlo.',
    manner: 'Tieni il pollice sul bordo delle carte quando sei in dubbio. Preferisci prendere una decisione provvisoria, a patto che si dica chi avrà il compito di verificarla.',
    publicRole: 'ha coordinato l’ordine dei lavori e sa quali decisioni sono state rimandate',
    ask: 'segnare la riga lasciata in sospeso e trovare chi può confermarne il contenuto',
  },
  {
    item: 'la stampa di prova con un’inquadratura tagliata',
    secret: 'Hai escluso dalla stampa di prova un’immagine in cui si vedeva una consegna privata. Conservi ancora la versione intera e puoi spiegare perché quella consegna era in programma.',
    conflict: 'Ti era stato promesso il diritto di pubblicare le immagini. Il permesso è stato ritirato poco prima dell’evento e vuoi sapere chi si è preso la responsabilità di farlo.',
    manner: 'Prima di fidarti di una scena descritta, chiedi che cosa rimaneva fuori dal campo visivo. Ti infastidisce chi tratta una posa come se fosse una fotografia spontanea.',
    publicRole: 'ha documentato i preparativi e conosce la differenza tra le immagini di prova e il resoconto pubblico',
    ask: 'far descrivere ciò che una stampa mostra e ciò che resta fuori dal bordo',
  },
  {
    item: 'l’elenco con un invito ricopiato',
    secret: 'Hai ricopiato a mano un invito per evitare di escludere una persona che aveva già affrontato il viaggio. La copia porta il tuo segno e può essere riconosciuta.',
    conflict: 'Un posto era stato garantito senza consultarti e ora due persone si aspettano di avere lo stesso diritto. Vuoi risolvere la disputa senza esporre chi hai aiutato.',
    manner: 'Ricordi come le persone preferiscono essere chiamate. Quando qualcuno confonde le buone intenzioni con una procedura corretta, gli chiedi quale impegno era stato preso.',
    publicRole: 'ha trattato gli inviti e ha gestito le contestazioni sui posti e le presenze',
    ask: 'confrontare chi risultava atteso con chi si è effettivamente presentato',
  },
  {
    item: 'la pagina di repertorio con un richiamo sul margine',
    secret: 'Hai conservato un richiamo a una vecchia pratica che ti era stato detto di togliere dal repertorio. Sapresti trovare la pagina originale, se qualcuno ti chiedesse il riferimento giusto.',
    conflict: 'Il tuo lavoro dipende dall’archivio. Una riorganizzazione vorrebbe trasferirne la custodia a chi firma i documenti senza consultarli.',
    manner: 'Sotto pressione chiedi sempre quale versione di una carta state leggendo. Ti irrita il verbo “risulta” quando nessuno sa indicare da dove.',
    publicRole: 'cura i documenti di lavoro e sa a chi chiedere l’originale di una copia',
    ask: 'far indicare il documento originale prima di discutere una copia',
  },
  {
    item: 'la segnalazione su una porta da controllare',
    secret: 'Hai registrato una porta fuori servizio con un giro di ritardo. La segnalazione porta l’ora in cui l’hai scritta e l’ora, diversa, in cui l’hai vista.',
    conflict: 'Dopo un precedente disguido stanno discutendo se affidare i controlli a un responsabile esterno. Vuoi che il gruppo distingua il ritardo sul foglio dal tuo comportamento sul posto.',
    manner: 'Quando due persone dicono «la porta», chiedi a ciascuna di indicarti quale. Ti fidi di chi torna sul posto insieme a te e accetta una correzione.',
    publicRole: 'conosce i passaggi tra gli spazi e ha raccolto le anomalie di servizio',
    ask: 'chiarire quale porta indica ciascun testimone prima di affrontare gli orari',
  },
  {
    item: 'la ricevuta a cui manca la seconda metà',
    secret: 'Hai accettato una consegna prima che arrivasse la seconda metà della ricevuta. Puoi confermare il passaggio, ma hai bisogno di un riscontro per dire chi si è fatto carico del seguito.',
    conflict: 'Aspetti da mesi una responsabilità stabile. Hai accettato di coprire un turno nella speranza che il favore contasse e ora qualcuno lo usa per mettere in dubbio la tua autonomia.',
    manner: 'Quando ti fanno tre domande insieme, rispondi a quella per cui hai un riscontro. Hai imparato a chiedere una copia prima che il foglio passi a un’altra persona.',
    publicRole: 'ha seguito le consegne di persona e conosce le ricevute ancora aperte',
    ask: 'individuare chi ha visto la consegna e chi ha soltanto firmato dopo',
  },
  {
    item: 'la scheda con il materiale sostituito',
    secret: 'Durante un intervento urgente hai sostituito un pezzo con quello di scorta. L’originale era già stato messo da parte e hai annotato il cambio su una scheda separata.',
    conflict: 'Il preventivo è stato contestato in pubblico. Vuoi che venga riconosciuto il costo della sostituzione prima che qualcuno presenti la tua disponibilità come un’ammissione di colpa.',
    manner: 'Appoggi gli oggetti in ordine prima di discutere del loro uso. Se una traccia poteva formarsi in due modi, lo dici anche quando tutti vorrebbero una risposta più semplice.',
    publicRole: 'si occupa degli interventi urgenti e ha verificato il materiale prima dell’evento',
    ask: 'stabilire se una traccia è nuova o appartiene a un intervento precedente',
  },
  {
    item: 'il taccuino con due versioni di una citazione',
    secret: 'Hai promesso di non attribuire una frase e poi l’hai trascritta accanto a un nome nel tuo taccuino. Puoi rivelare la frase dopo aver chiesto al testimone il permesso.',
    conflict: 'Ti hanno promesso un’intervista in cambio di un resoconto favorevole. Preferisci perdere l’intervista piuttosto che attribuire a una fonte parole che non ha detto.',
    manner: 'Rileggi ad alta voce la frase prima di scriverla. Una pausa o una parola sostituita ti interessano più della sicurezza con cui qualcuno parla.',
    publicRole: 'ha raccolto dichiarazioni prima dell’evento e sa quali erano destinate alla pubblicazione',
    ask: 'separare la frase udita personalmente dalla citazione riportata da altri',
  },
  {
    item: 'il foglio con le firme della delegazione',
    secret: 'Hai raccolto firme per contestare una decisione. Una persona ha firmato e poi ti ha chiesto di ritirare il suo nome. L’orario della richiesta può essere confermato.',
    conflict: 'Devi rispondere a chi ti ha dato mandato. Vuoi portare a casa un impegno verificabile anche se qualcuno nel gruppo preferirebbe una promessa informale.',
    manner: 'Sai accettare un disaccordo se è chiaro su quale fatto verte. Prima di chiudere una discussione chiedi chi era presente quando è stata presa la decisione.',
    publicRole: 'rappresenta un gruppo che aveva chiesto alla vittima un chiarimento pubblico',
    ask: 'controllare se la firma documenta una presenza o soltanto una presa di posizione',
  },
  {
    item: 'la scaletta con la durata dei segnali',
    secret: 'Hai lasciato ripetere un segnale che nella scaletta figurava una volta sola. Conservi una nota delle due esecuzioni e puoi evitare che gli orari vengano confusi.',
    conflict: 'Una modifica decisa senza avvertirti ha fatto saltare la sequenza che avevi preparato. Vuoi stabilire chi l’ha autorizzata prima di promettere che non si ripeterà.',
    manner: 'Ripeti piano le indicazioni prima di darle. Quando due versioni sembrano identiche chiedi sempre quale delle due è avvenuta prima.',
    publicRole: 'ha dato i segnali dell’evento e può spiegare quale sequenza era stata concordata',
    ask: 'mettere in ordine due segnali descritti con le stesse parole',
  },
  {
    item: 'l’annotazione sull’annuncio saltato',
    secret: 'Hai cancellato un annuncio dopo che ti era stato già consegnato il testo. Conservi l’annotazione con l’ora della richiesta e puoi riferire da dove proveniva.',
    conflict: 'Ti hanno chiesto di prenderti la responsabilità dell’interruzione senza mostrarti la richiesta che l’aveva motivata. Vuoi un testimone che possa parlare dell’ordine ricevuto.',
    manner: 'Ti viene naturale chiedere chi doveva sentire un messaggio e chi poteva davvero ascoltarlo. Modifichi una versione solo quando puoi dire esattamente che cosa cambia.',
    publicRole: 'ha gestito gli annunci e conserva la successione dei messaggi previsti',
    ask: 'distinguere chi poteva ascoltare un annuncio da chi lo aveva già ricevuto',
  },
  {
    item: 'il talloncino della sistemazione cambiata',
    secret: 'Hai trasferito una prenotazione su richiesta diretta e il talloncino originale è rimasto al tuo banco. Puoi provare lo spostamento solo confrontandolo con la copia aggiornata.',
    conflict: 'L’assegnazione ha scontentato una persona che ti aveva pagato per un posto preciso. Vuoi trovare un modo per documentare il cambio e giustificare il rimborso.',
    manner: 'Impari prima i numeri e poi i nomi. Quando qualcuno confonde il posto prenotato con quello realmente occupato, gli chiedi chi ha accompagnato l’ospite.',
    publicRole: 'ha seguito gli spostamenti di posto e sa quali assegnazioni sono state aggiornate',
    ask: 'mettere a confronto l’assegnazione originaria e quella effettiva',
  },
];

export const personalFindings = [
  [
    ['Una riga ancora aperta', 'Sulla copia a matita il controllo generale è segnato come concluso. Al suo fianco la casella della firma è vuota. Il segno di spunta è tuo e risale alle 20:38, quando gli spazi destinati al pubblico erano già pronti. Chiedi chi era incaricato di prendere in carico i fogli prima dell’annuncio.'],
    ['Il compito trasferito', 'La richiesta di completare il controllo fu trasferita alle 20:44. L’annotazione a matita è nella tua grafia, la sigla di ricezione è quella di chi teneva il banco. Mostrale entrambe e chiedi se il trasferimento riguardava il lavoro da finire o soltanto la custodia del foglio.'],
    ['La firma restituita', 'Il foglio è rientrato al banco dopo la scoperta. In coda compare la formula «visto alla riconsegna». Chiedi al gruppo di trattare quella firma come conferma della presa in carico dopo il fatto. La tua casella delle 20:38 resta una spunta di lavoro incompleto.'],
  ],
  [
    ['Il margine della stampa', 'L’ora sulla fotografia di prova è 20:41. La stampa consegnata agli ospiti comincia due centimetri più a sinistra dell’inquadratura intera. Nello spazio tagliato si distingue un banco già aperto per le consegne. Puoi offrire l’originale a chi sta cercando di capire dove si lasciavano gli oggetti prima dell’interruzione.'],
    ['Lo scatto di controllo', 'Hai fotografato il banco di servizio alle 20:46. Vi compare la cartella delle immagini, con le copie stampate già pronte e prive della veduta intera. Se qualcuno ha visto solo le stampe, puoi dirgli dove trovare il materiale originale senza attribuire al suo racconto una fonte sbagliata.'],
    ['Un riquadro di troppo', 'La fotografia intera della preparazione fu archiviata con due scatti ravvicinati. La loro sequenza è leggibile sul bordo. Il secondo mostra che il banco era aperto al materiale in arrivo. La stampa ritagliata non poteva mostrare quella stessa informazione e spiega perché all’inizio c’erano due versioni.'],
  ],
  [
    ['L’invito ricopiato', 'Sul talloncino ricopiato compare una piccola parentesi tracciata da te. Segnala un invito verificato al banco alle 20:34. Puoi confermare la correzione senza fare il nome dell’ospite aiutato. Chiedi al tuo interlocutore di distinguere in che momento un nome in lista diventa una presenza verificata.'],
    ['Il posto promesso due volte', 'Sul foglio di lavoro ci sono due richieste per lo stesso posto, arrivate a orari diversi. Hai accolto soltanto quella riconsegnata al banco entro le 20:45 e il foglio porta un segno di apertura accanto alla richiesta ancora valida. Usa il segno per spiegare perché alcuni ricordavano un’assegnazione poi cambiata.'],
    ['La spunta del banco', 'Il personale ha conservato il foglio dei posti accanto alle firme di consegna. Per un posto disputato il talloncino ricopiato corrisponde alla firma delle 20:34. Puoi confermare a chi te lo chiede che la differenza di grafia dipende dalla correzione all’ingresso.'],
  ],
  [
    ['Il richiamo a margine', 'Accanto alla pratica di questa sera hai lasciato il riferimento a un fascicolo più vecchio. Chi ha preparato le copie per gli ospiti ha usato il numero del programma. Per risalire al testo destinato alla lettura serve il richiamo lungo rimasto sul margine, con anno e numero di deposito.'],
    ['La consultazione sospesa', 'Il fascicolo per l’intervento delle 21:00 risulta in consultazione ma nel repertorio vedi ancora un richiamo a una vecchia pratica. La scheda è stata annotata alle 20:40. Usa il richiamo per chiedere se le persone al tavolo hanno letto una copia del programma oppure una copia dei documenti.'],
    ['L’originale accantonato', 'Prima dell’annuncio gli originali erano in una cartella separata dal materiale stampato. Il richiamo a margine porta alla cartella giusta. Se la copia che qualcuno cita reca il numero del programma, aiutalo a individuare l’allegato sul quale basare la sua dichiarazione.'],
  ],
  [
    ['La porta segnata', 'Hai controllato il passaggio interno alle 20:39 e hai scritto la segnalazione qualche minuto dopo. Le due ore compaiono sulla copia con indicazioni diverse. Mostrale insieme se qualcuno dice di aver letto l’ora del controllo sul foglio appeso all’ingresso.'],
    ['Il giro del presidio', 'Il giro di controllo delle 20:44 riguarda il passaggio interno. La ricognizione presso il luogo di ritrovo era affidata a un altro addetto. Chiedi alla persona con cui parli dove si trovava chi poteva osservare ciascuna zona, usando i due percorsi sulla pianta.'],
    ['La mappa corretta', 'Sulla mappa del personale la porta contrassegnata ha un tratto a matita verso l’interno. Sai chi l’ha aggiunto perché eri presente al giro. Quando si confrontano movimenti e orari, puoi dire quali indicazioni della tua scheda descrivono il passaggio anziché una presenza osservata.'],
  ],
  [
    ['La mezza ricevuta', 'La prima metà della ricevuta porta l’ora 20:42. L’altra era richiesta al rientro, quindi nessuno poteva firmarla durante il passaggio. Segnati chi parla della presa in carico, perché spesso quella persona ha visto uno solo dei due passaggi.'],
    ['Il secondo passaggio', 'Nella busta di riconsegna c’è il riferimento a una ricevuta dell’andata, con un numero uguale al tuo. L’ora dello smistamento è stampata e la conferma della persona che ha ritirato la busta è scritta a mano. Sono fonti diverse: individua chi era al banco e chi ha letto il numero dopo.'],
    ['Ricevuta riunita', 'Le due metà della ricevuta coincidono lungo il taglio. La prima documenta il ritiro, la seconda il ritorno al banco. Puoi raccontare di aver accettato il primo passaggio prima che arrivasse la seconda metà. Spiega al tuo interlocutore quale ora appartiene al giro iniziale.'],
  ],
  [
    ['Il pezzo di scorta', 'La scheda di preparazione elenca due pezzi identici in apparenza. Hai segnato quello di scorta con la sigla del materiale preso a prestito. Se qualcuno parla di quello che ha visto prima dell’apertura, chiedigli di descrivere la sigla prima di attribuire la traccia a una persona.'],
    ['Il controllo successivo', 'Hai completato la scheda del materiale alle 20:47. Il pezzo tolto era già stato messo da parte. Puoi spiegare come lo distingui da quello allora in uso, e quando hai visto per l’ultima volta entrambi. Chiedi chi controllava il deposito al momento del cambio.'],
    ['La data del ricambio', 'Il ricambio compare in una colonna aggiunta a mano, datata 20:47. Chi ha stampato la dotazione ha usato la colonna precedente. Se serve chiarire una provenienza, guida il gruppo fino all’ultima riga pertinente e racconta il passaggio che hai seguito in persona.'],
  ],
  [
    ['Due verbi nel taccuino', 'Hai una citazione riportata due volte. In una versione del taccuino compare «visto», nell’altra «saputo». Il primo verbo era tuo e l’hai corretto quando la fonte ha precisato di aver letto una nota. Chiedi che lo stesso controllo venga fatto sulle testimonianze citate oggi.'],
    ['La nota delle 20:53', 'Hai datato la frase della scoperta nel momento in cui il personale stava radunando gli ospiti. Chi te l’ha raccontata aveva letto il messaggio di servizio. Puoi riferire a quale ora è stata trascritta la notizia e chiedere una fonte per gli avvenimenti precedenti.'],
    ['La fonte può parlare', 'La persona da cui hai raccolto la notizia ha accettato di dichiarare che l’ha ricevuta dal personale. La versione scritta, che sembrava il racconto di un testimone presente sulla scena, può essere letta con la correzione a margine. Offrila a chi sta preparando il resoconto comune.'],
  ],
  [
    ['Firme raccolte presto', 'Il foglio con le firme della delegazione è stato chiuso alle 20:37. Una firma prova il sostegno alla richiesta fatta alla vittima e documenta il passaggio al banco prima di quell’ora. Poni la domanda giusta a chi vuole usarla per ricostruire gli spostamenti più tardi.'],
    ['La richiesta di ritiro', 'Una persona ha chiesto di ritirare la propria firma prima delle 20:45. La richiesta è datata e un addetto era presente. Puoi raccontare il passaggio e dire che il testo della delegazione riguarda l’intervento pubblico, con una richiesta distinta dalla questione economica.'],
    ['Il testo rimasto agli atti', 'Il testo depositato con le firme chiede alla vittima di impegnarsi a conservare i documenti pubblici. Chi aveva chiesto di ritirare il proprio nome temeva che la richiesta venisse interpretata come una protesta contro di lei. Se il gruppo ha confuso le due cose, puoi mostrare le righe del testo.'],
  ],
  [
    ['Lo stesso suono due volte', 'Sulla scaletta l’avviso di preparazione ha una durata di cinque secondi. Hai fatto partire lo stesso avviso una seconda volta e hai segnato entrambe le letture sul retro. Chiedi ai testimoni con quale azione del personale associano il suono che ricordano.'],
    ['Il richiamo e il fermo', 'L’avviso di preparazione si chiude con il segnale successivo previsto in scaletta. Il fermo delle 20:53 è invece un’istruzione riferita a voce dal personale. Se qualcuno mescola i due ricordi, puoi chiedergli quando ha smesso di preparare il proprio intervento.'],
    ['La scala degli orari', 'Un addetto ha trascritto le ore della scaletta scegliendo come fonte il foglio sul retro. Vedi ancora le due righe consecutive. Aiuta chi deve presentare gli orari al tavolo a distinguere la ripetizione del segnale di preparazione dal fermo dopo la scoperta.'],
  ],
  [
    ['L’annuncio rimasto al banco', 'La frase messa sul banco per l’annuncio diceva di attendere le 21:00. Tu l’hai avuta prima che venisse ripetuta agli ospiti. Quando due versioni differiscono, puoi chiedere a ciascuno se ha sentito l’invito o visto il foglio con il testo.'],
    ['Il cambio consegnato a voce', 'Hai annotato l’ora di una modifica al testo mentre il foglio era ancora sul banco. Chi era in sala ha potuto ascoltare solo la frase poi letta. Proponi a un altro ospite di ricostruire su quale delle due versioni si basa una dichiarazione.'],
    ['La richiesta datata', 'Nel registro del banco è rimasta la ricevuta della modifica. Registra la presa in carico del testo, mentre la notizia dell’interruzione alle 20:53 è nel foglio successivo. Indica questi riferimenti a chi deve fissare l’ultima ora certa prima della scoperta.'],
  ],
  [
    ['La copia della prenotazione', 'Il talloncino originale riporta il primo posto assegnato. La copia aggiornata ha un numero in più sul bordo, aggiunto quando hai fatto il cambio. Puoi chiedere a un ospite quale foglio ha visto prima di discutere dove si trovasse una certa persona.'],
    ['Il trasferimento confermato', 'La modifica di posto è stata confermata al banco prima dell’avviso al pubblico. La persona che ha portato il talloncino lo ha lasciato nel vassoio e tu l’hai spuntato. Confronta la copia con chi è passato dal banco, se qualcuno usa ancora il riferimento precedente.'],
    ['Il posto realmente usato', 'Al termine della ricognizione il personale ha riportato sulla copia aggiornata chi ha accompagnato gli ospiti al posto. Per determinare una posizione, cerca quella seconda annotazione dopo la prenotazione. Sai riconoscere il talloncino cambiato e raccontare quando lo hai visto tornare.'],
  ],
] as const;
