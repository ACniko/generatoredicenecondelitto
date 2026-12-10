import type { CaseProof, Character, EvidenceClue, StoryData } from '../types';

const firstNames = ['Elena', 'Cesare', 'Viola', 'Tommaso', 'Ada', 'Pietro', 'Lea', 'Gabriele', 'Irene', 'Matteo', 'Nora', 'Dario'];
const surnames = ['Serra', 'Valli', 'Bellini', 'Ferri', 'Costa', 'Riva', 'Leoni', 'Greco', 'Neri', 'Venturi', 'Sala', 'Moretti'];
const roles = ['curatore della mostra', 'fotografo della serata', 'responsabile degli ospiti', 'archivista dell’associazione', 'custode delle sale', 'assistente di palco', 'restauratore', 'cronista', 'rappresentante dei soci', 'direttore artistico', 'addetto alle luci', 'referente delle prenotazioni'];
const styles = [
  'Ti piace presentare le persone fra loro. Quando il gruppo si divide, cerchi una domanda che tutti possano capire e inviti chi ha parlato meno a rispondere.',
  'Preferisci i dettagli ai discorsi generici. Prima di farti un’opinione ascolti con calma, cercando di capire quali parole sono osservazioni e quali sono semplici impressioni.',
  'Ti senti a tuo agio quando tutti riescono a parlare. Se qualcuno prende troppo spazio, riporti la conversazione al punto con una domanda breve e gentile.',
  'Hai pazienza con chi non ricorda subito. Ti viene naturale mettere in ordine le versioni e chiedere quale dettaglio può essere raccontato senza interpretazioni.',
  'Ti fidi dei gesti concreti. Quando una discussione diventa tesa, suggerisci una verifica semplice e lasci che siano gli altri a spiegare cosa ne pensano.',
  'Sei abituato a fare molte cose insieme, ma preferisci affrontare le domande una alla volta. Ti piace far parlare persone che di solito restano in disparte.',
];
const conversation = [
  'Ti incuriosisce come osserva le persone. Lascialo parlare per primo e chiedi cosa gli è rimasto impresso.',
  'Ti piace la sua precisione, anche se tende a interrompere. Invitalo a formulare una domanda alla volta.',
  'Lo trovi disponibile ma difficile da interpretare. Chiedi come descriverebbe la situazione con parole sue.',
  'Stimi il suo modo pratico di affrontare i problemi. Proponigli di confrontare due versioni prima di scegliere.',
  'Ti sembra sensibile alla pressione degli altri. Parlaci in disparte e lasciagli il tempo di rispondere.',
  'Apprezzi che non ami trarre subito conclusioni. Chiedigli che cosa lo farebbe cambiare idea.',
];
const premises = [
  { title: 'L’ultima apertura', venue: 'una villa aperta al pubblico', victim: 'Andrea Valenti', secret: 'un ammanco nel fondo per il restauro', motive: 'Il controllo dei conti avrebbe rivelato che parte dei fondi era stata deviata per coprire spese personali.', falseItem: 'un guanto scuro', falseAnswer: 'Il guanto faceva parte del materiale del fotografo ed era già visibile in una fotografia precedente.' },
  { title: 'Il registro delle ombre', venue: 'un teatro storico', victim: 'Roberto Amati', secret: 'ricevute per noleggi mai effettuati', motive: 'L’annuncio avrebbe smascherato le false ricevute e portato alla revoca dell’incarico.', falseItem: 'un biglietto strappato', falseAnswer: 'Il biglietto proveniva da una prova generale e il suo numero apparteneva a un blocchetto annullato.' },
  { title: 'Il verbale di mezzanotte', venue: 'un museo allestito per un ricevimento', victim: 'Paolo Orsini', secret: 'autorizzazioni alterate per una vendita privata', motive: 'Il verbale stava per rendere pubblica la vendita irregolare e il vantaggio personale che ne derivava.', falseItem: 'una busta sigillata', falseAnswer: 'La busta conteneva il programma di sala, come conferma la copia identica al banco degli ospiti.' },
] as const;
const knownSettings: Array<[RegExp, string]> = [
  [/stazione spaziale|missione spaziale|astronave|orbitale/iu, 'in una stazione spaziale'],
  [/treno|ferroviari[oa]/iu, 'a bordo di un treno notturno'],
  [/villa vittoriana/iu, 'in una villa vittoriana'],
  [/maniero|castello/iu, 'in un antico maniero'],
  [/hollywood|red carpet/iu, 'in un teatro di Hollywood'],
  [/ballo in maschera/iu, 'in un palazzo allestito per un ballo in maschera'],
  [/villa/iu, 'in una villa aperta al pubblico'],
  [/teatro/iu, 'in un teatro storico'],
  [/museo/iu, 'in un museo'],
];
const rounds = [1, 2, 3] as const;
const attributes = [
  { yes: 'nel corridoio di servizio', no: 'nella sala ospiti', label: 'Fotogramma delle 20:50' },
  { yes: 'con tesserino ambra', no: 'con tesserino blu', label: 'Fotografia della porta' },
  { yes: 'con la chiave di servizio', no: 'senza la chiave di servizio', label: 'Registro delle chiavi' },
] as const;

export function verifyProof(story: StoryData): { valid: boolean; remaining: string[][] } {
  const remaining: string[][] = [];
  if (story.proof?.version !== 1 || !Array.isArray(story.proof.steps) || story.proof.steps.length !== 3 ||
      !Array.isArray(story.characters) || !Array.isArray(story.evidence) || !Array.isArray(story.solution?.culprits)) return { valid: false, remaining };
  const names = story.characters.map(character => character.name);
  let candidates = names;
  const recipients = new Set<string>();
  for (const [index, step] of story.proof.steps.entries()) {
    if (!step || !Array.isArray(step.compatibleNames)) return { valid: false, remaining };
    const clue = story.evidence.find(entry => entry.id === step.clueId);
    if (!clue || clue.type !== 'decisive' || clue.round !== index + 1 || step.round !== clue.round ||
        clue.recipients.length !== 1 || !names.includes(clue.recipients[0]) || recipients.has(clue.recipients[0]) ||
        clue.recipients.some(name => story.solution.culprits.includes(name)) ||
        step.compatibleNames.some(name => !names.includes(name) || !clue.content.includes(name))) return { valid: false, remaining };
    recipients.add(clue.recipients[0]);
    const visibleNames = clue.content.slice(clue.content.lastIndexOf(':') + 1).replace(/\.$/u, '').split(',').map(name => name.trim());
    if (JSON.stringify(visibleNames) !== JSON.stringify(step.compatibleNames)) return { valid: false, remaining };
    const next = candidates.filter(name => visibleNames.includes(name));
    if (next.length >= candidates.length) return { valid: false, remaining };
    candidates = next;
    remaining.push(candidates);
  }
  return {
    valid: remaining[0].length > 1 && remaining[1].length > 1 && candidates.length === 1 &&
      story.solution.culprits.length === 1 && candidates[0] === story.solution.culprits[0],
    remaining,
  };
}

export function generateVerifiedMystery(count: number, rawTheme: string, seed: number): StoryData {
  if (!Number.isInteger(count) || count < 4 || count > 12) throw new Error('Scegli da 4 a 12 partecipanti.');
  const theme = rawTheme.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!theme) throw new Error('Scegli un tema prima di generare la storia.');
  const n = seed >>> 0;
  const caseFile = premises[n % premises.length];
  const setting = knownSettings.find(([pattern]) => pattern.test(theme))?.[1] ?? 'in ' + caseFile.venue;
  const culpritIndex = Math.floor(n / 3) % count;
  const cast = Array.from({ length: count }, (_, i) => ({
    name: firstNames[(i + n % 12) % 12] + ' ' + surnames[(i + Math.floor(n / 12) % 12) % 12],
    role: roles[i],
    group: i === culpritIndex ? -1 : ((i - culpritIndex + count) % count - 1) % 3,
  }));
  const culprit = cast[culpritIndex];
  const witnesses = [1, 2, 3].map(offset => cast[(culpritIndex + offset) % count]);
  const steps: CaseProof['steps'] = rounds.map((round, i) => ({
    clueId: 'Prova ' + round,
    round,
    compatibleNames: cast.filter(person => person.group !== i).map(person => person.name),
  }));
  const evidence: EvidenceClue[] = cast.flatMap((person, index) => rounds.map((round) => {
    const j = round - 1;
    const step = steps[j];
    if (witnesses[j] === person) {
      const statements = [
        'Il filmato delle 20:50 riprende la persona che aggredisce la vittima nel corridoio. Il volto è fuori campo. Incrociando il filmato con il registro degli accessi, le sole persone compatibili con quella posizione sono:',
        'Il fotogramma successivo, nella stessa ripresa senza interruzioni, mostra un tesserino ambra sulla persona che ha appena aggredito la vittima. I tesserini sono nominativi, sono stati controllati all’ingresso e nessuno è stato sostituito. Portavano il tesserino ambra:',
        'Nella stessa ripresa l’aggressore apre la porta con una chiave di servizio. Il riscontro tra la serratura e il registro conferma che si tratta di una delle chiavi assegnate. Il controllo esclude prestiti e duplicati. Avevano una chiave:',
      ];
      return {
        id: step.clueId, title: attributes[j].label, round, recipients: [person.name], type: 'decisive' as const,
        content: statements[j] + ' ' + step.compatibleNames.join(', ') + '.',
        solutionLink: 'La prova esclude chi non compare in questo elenco. Incrocia i nomi con le altre due prove.',
        organizerNote: 'Invita il destinatario a leggere tutti i nomi, senza suggerire quali coincidano con gli altri elenchi.',
      };
    }
    const detailsByRound = [
      [
        ['Programma della serata', 'Alle 21:00 ' + caseFile.victim + ' avrebbe letto il verbale amministrativo. Il programma era disponibile all’ingresso.'],
        ['Planimetria esposta', 'La planimetria del ricevimento mostra un solo ingresso alla zona di servizio dalla sala ospiti. Il foyer è un ambiente distinto.'],
        ['Orologio di sala', 'Le immagini del varco e l’orologio della sala erano sincronizzati prima del ricevimento. Per confrontare le testimonianze si usa l’orario delle immagini.'],
        ['Annuncio interrotto', 'Alle 20:50 il ricevimento si ferma dopo il rumore. Il programma di sala non registra nessuna lettura del verbale prima della scoperta del corpo.'],
      ],
      [
        ['Oggetto nel foyer', 'Nel foyer è stato trovato ' + caseFile.falseItem + '. Non è stato visto nel corridoio di servizio.'],
        ['Deposito degli oggetti', 'Al banco del foyer vengono lasciati oggetti di servizio. Un oggetto ritrovato lì non dimostra l’ingresso di chi lo ha usato nel corridoio.'],
        ['Inventario del foyer', 'L’oggetto trovato nel foyer compare nella lista delle cose da ricollocare, separata dai registri della zona di servizio. Non usarlo per stabilire l’ora del delitto.'],
        ['Segnalazione di sala', 'Una segnalazione cita l’oggetto del foyer e il rumore delle 20:50 come fatti separati. Chiedi se esiste una prova che li colleghi.'],
      ],
      [
        ['Riscontro sull’oggetto', caseFile.falseAnswer],
        ['Estratto del verbale', 'Il verbale documenta ' + caseFile.secret + '. È la ragione dell’annuncio interrotto; l’indagine su chi ha aggredito la vittima richiede le tre prove del varco.'],
        ['Registro di consegna', 'La copia del verbale è stata ritrovata in archivio. Il banco degli ospiti conserva invece solo il programma e gli oggetti di servizio. Questo separa la pista del foyer dal movente.'],
        ['Chiusura della pista', caseFile.falseAnswer + ' La ricostruzione dell’aggressione dipende dalla posizione, dal tesserino e dalla chiave, non dall’oggetto.'],
      ],
    ];
    const detailIndex = round === 3 && person === witnesses[0] ? 1
      : round === 3 && person === witnesses[1] ? 0
      : index % 4;
    const [clueTitle, detail] = detailsByRound[j][detailIndex];
    return {
      id: 'Nota ' + (index + 1) + '.' + round, title: clueTitle, round,
      recipients: [person.name], type: round === 2 ? 'red-herring' as const : 'corroborating' as const,
      content: detail,
      solutionLink: ['Conferma che la vittima stava per fare un annuncio.', 'L’oggetto motiva un sospetto iniziale. Il riscontro del terzo round chiarisce perché non vale come prova.', 'Completa il contesto del verbale o chiarisce la pista del foyer.'][j],
      organizerNote: 'Distribuisci solo nel round indicato. Se il gruppo ha già questo dettaglio, chiedi al destinatario di confermarlo.',
    };
  }));
  const characters: Character[] = cast.map((person, i) => {
    const others = cast.filter(other => other !== person);
    const isCulprit = person === culprit;
    const portrait = styles[i % styles.length];
    const roundInfo = (round: 1 | 2 | 3) => {
      const j = round - 1;
      const partner = witnesses[j] === person ? others[(i + j) % others.length] : witnesses[j];
      return [
        'Fatti che conosci: ' + ['Ricordi dove ti trovavi alle 20:50 e puoi confrontare la tua posizione con le osservazioni degli altri.', 'Il tuo tesserino è quello registrato all’ingresso. Solo il secondo riscontro spiega perché il colore diventa rilevante.', 'Ricordi se avevi una chiave di servizio. Il controllo delle chiavi deve essere confrontato con gli altri riscontri.'][j],
        'Cosa puoi rivelare: puoi dire che eri ' + (person.group === j ? attributes[j].no : attributes[j].yes) + '. Puoi leggere l’indizio che ricevi in questa busta.',
        'Obiettivo concreto: chiedi a ' + partner.name + ' di leggere o confrontare un nome della prova del round. Segna una persona che il gruppo può escludere e spiega perché.',
        'Informazione nuova: ' + ['Il gruppo riceve il primo riscontro sulla posizione delle persone.', 'Ora potete confrontare il primo elenco con il colore del tesserino.', 'Il controllo delle chiavi completa il confronto. Usa tutte e tre le prove prima di accusare.'][j],
      ].join('\n');
    };
    return {
      name: person.name, isCulprit,
      initialDescription: person.name + ' si occupa del ricevimento come ' + person.role + '. Ha partecipato alla preparazione dell’evento e conosce gli spazi principali. Durante il gioco presenta agli altri il tuo ruolo e chiedi cosa hanno osservato, senza anticipare le informazioni che riceverai più tardi.\n\n' + portrait,
      relationships: 'Hai collaborato con ' + others[0].name + ' all’accoglienza e hai incontrato ' + others[1].name + ' durante i preparativi. Puoi usare questi contatti per iniziare la discussione. Chiedi sempre se un dettaglio deriva da un’osservazione diretta o se è stato riferito da un’altra persona.',
      secretsAndMotives: isCulprit
        ? 'Hai causato la morte di ' + caseFile.victim + ' nel corridoio di servizio per impedire l’annuncio. ' + caseFile.motive + ' Puoi tacere il movente e proporre spiegazioni alternative ai fatti, senza negare ciò che risulta dai documenti.'
        : 'Non hai partecipato al delitto. Avevi lasciato in sospeso un compito legato al ricevimento e temi di essere giudicato per questo. Puoi spiegare il ritardo senza inventare un alibi. Condividi le tue osservazioni quando il gruppo discute il riscontro del round.',
      opinionsOnOthers: others.map((other, index) => ({ characterName: other.name, opinion: conversation[(i + index) % conversation.length] })),
      round1Info: roundInfo(1), round2Info: roundInfo(2), round3Info: roundInfo(3),
    };
  });
  const result: StoryData = {
    proof: { version: 1, steps },
    title: caseFile.title + ' — ' + theme,
    commonDocument: {
      introduction: 'Il ricevimento «' + theme + '» si svolge ' + setting + '. Gli ospiti si aspettano una serata tranquilla, ma ' + caseFile.victim + ', responsabile dell’evento, ha annunciato che alle 21:00 leggerà un verbale importante. Alle 20:50 un rumore interrompe le conversazioni. Poco dopo viene trovato senza vita nel corridoio di servizio. L’annuncio non avviene e nessuno può lasciare la struttura finché il gruppo non ha ricostruito la sequenza dei fatti. Ciascun ospite possiede una parte delle informazioni. Scambiate testimonianze, usate gli indizi consegnati nei tre round e motivate l’accusa con più di un riscontro.',
      crimeSceneMapDescription: 'Dall’ingresso si accede al foyer e poi alla sala ospiti. Una sola porta di servizio conduce dalla sala al corridoio dove è stato trovato il corpo; il corridoio termina nell’archivio. Il banco degli ospiti si trova nel foyer, lontano dalla porta. I due fotogrammi e il registro riguardano il varco di servizio. Non occorre esplorare fisicamente i locali: la pianta descrittiva e le prove distribuite contengono le informazioni necessarie per giocare.',
      characterOverviews: cast.map(person => person.name + ' — ' + person.role + ' del ricevimento.').join('\n\n'),
    },
    characters, evidence,
    solution: {
      culprits: [culprit.name],
      motive: caseFile.motive,
      how: 'Alle 20:50 ' + culprit.name + ' raggiunge ' + caseFile.victim + ' nel corridoio di servizio e lo aggredisce per impedirgli di leggere il verbale. La ricostruzione si basa sulla presenza nel corridoio, sul tesserino ambra e sulla chiave di servizio.',
      backstory: caseFile.victim + ' aveva scoperto ' + caseFile.secret + ' e intendeva annunciarlo durante il ricevimento. ' + caseFile.falseAnswer + ' Questo oggetto non identifica chi è entrato nel corridoio. Il verbale spiega perché il responsabile voleva impedire l’annuncio. La combinazione delle tre prove identifica chi ha potuto raggiungere la vittima.',
      deductionChain: [
        'Prova 1: conserva solo i nomi del fotogramma delle 20:50, che documenta chi era nel corridoio.',
        'Prova 2: fra quei nomi conserva solo chi portava il tesserino ambra.',
        'Prova 3: fra i nomi rimasti conserva solo chi disponeva di una chiave di servizio.',
        'L’unico nome comune alle tre prove è ' + culprit.name + '. Il verbale chiarisce il movente, mentre l’oggetto nel foyer non era collegato al delitto.',
      ],
    },
  };
  if (!verifyProof(result).valid) throw new Error('Il caso non ha superato la verifica delle prove.');
  return result;
}
