import type { CaseFact, CaseParticipant, CasePlan, CaseProof, Character, EvidenceClue, StoryData } from '../types';
import { atLocation, dossiers, personalFindings, proofStructures, settingPhrase, settings } from './mysteryCatalog.ts';

function verifyLegacyProof(story: StoryData): { valid: boolean; remaining: string[][] } {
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

const firstNames = ['Elena', 'Cesare', 'Viola', 'Tommaso', 'Ada', 'Pietro', 'Lea', 'Gabriele', 'Irene', 'Matteo', 'Nora', 'Dario'];
const surnames = ['Serra', 'Valli', 'Bellini', 'Ferri', 'Costa', 'Riva', 'Leoni', 'Greco', 'Neri', 'Venturi', 'Sala', 'Moretti'];
const rounds = [1, 2, 3] as const;
const decisiveMarker = 'Nomi compatibili con questo riscontro: ';
type Round = typeof rounds[number];
type Person = { id: string; name: string; index: number; role: string; dossier: typeof dossiers[number] };

function sameItems<T>(first: T[], second: T[]) {
  return first.length === second.length && first.every((item, index) => item === second[index]);
}

export function verifyProof(story: StoryData): { valid: boolean; remaining: string[][] } {
  const proof = verifyLegacyProof(story);
  if (!story.casePlan || !proof.valid) return proof;
  const plan = story.casePlan;
  if (plan.version !== 1 || !Array.isArray(plan.participants) || !Array.isArray(plan.facts)) return { ...proof, valid: false };
  const byId = new Map(plan.participants.map(person => [person.id, person.name]));
  const name = byId.get(plan.culpritId);
  const facts = new Map(plan.facts.map(fact => [fact.clueId, fact]));
  const motive = facts.get(plan.motiveClueId);
  const closure = facts.get(plan.redHerringResolutionClueId);
  const decisiveFacts = plan.facts.filter(fact => fact.type === 'decisive');
  const valid = byId.size === story.characters.length &&
    sameItems([...byId.values()], story.characters.map(person => person.name)) &&
    name === story.solution.culprits[0] &&
    facts.size === plan.facts.length && facts.size === story.evidence.length &&
    new Set(story.evidence.map(clue => clue.id)).size === facts.size &&
    story.evidence.every(clue => {
      const fact = facts.get(clue.id);
      return fact && fact.content === clue.content && fact.title === clue.title && fact.round === clue.round &&
        fact.type === clue.type && sameItems([byId.get(fact.holderId)], clue.recipients);
    }) &&
    story.proof!.steps.every(step => {
      const fact = facts.get(step.clueId);
      return fact?.compatibleParticipantIds &&
        sameItems(fact.compatibleParticipantIds.map(id => byId.get(id)), step.compatibleNames) &&
        fact.content.endsWith(decisiveMarker + step.compatibleNames.join(', ') + '.');
    }) &&
    decisiveFacts.length === 3 && decisiveFacts.every(excluded =>
      plan.participants.filter(person => decisiveFacts.every(fact =>
        fact === excluded || fact.compatibleParticipantIds?.includes(person.id))).length > 1) &&
    motive?.round === 3 && !!name && motive.content.includes(name) &&
    plan.redHerringClueIds.length > 0 && plan.redHerringClueIds.every(id => {
      const fact = facts.get(id);
      return fact?.round === 2 && fact.type === 'red-herring';
    }) && closure?.round === 3;
  return { ...proof, valid: Boolean(valid) };
}

function shuffle<T>(values: T[], seed: number) {
  const result = values.slice();
  for (let index = result.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const position = Math.floor(seed / 4294967296 * (index + 1));
    [result[index], result[position]] = [result[position], result[index]];
  }
  return result;
}

interface GenerationOptions {
  recentFingerprints?: string[];
}

function pickCase(theme: string, seed: number, recents: string[]) {
  const requested = settings.filter(setting => setting.pattern.test(theme));
  const explicitPlaces = requested.filter(setting => setting.id !== 'ballo');
  const matching = explicitPlaces.length ? explicitPlaces : requested;
  const choices = (matching.length ? matching : settings).flatMap(setting =>
    proofStructures.map(structure => ({ setting, structure, fingerprint: setting.id + '/' + structure.id })));
  const ordered = choices.slice(seed % choices.length).concat(choices.slice(0, seed % choices.length));
  return ordered.find(candidate => !recents.includes(candidate.fingerprint)) ??
    ordered.reduce((oldest, candidate) =>
      recents.lastIndexOf(candidate.fingerprint) < recents.lastIndexOf(oldest.fingerprint) ? candidate : oldest);
}

export function generateVerifiedMystery(count: number, rawTheme: string, seed: number, options: GenerationOptions = {}): StoryData {
  if (!Number.isInteger(count) || count < 4 || count > 12) throw new Error('Scegli da 4 a 12 partecipanti.');
  const theme = rawTheme.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!theme) throw new Error('Scegli un tema prima di generare la storia.');
  const n = seed >>> 0;
  const { setting, structure, fingerprint } = pickCase(theme, n, options.recentFingerprints ?? []);
  const phrase = settingPhrase(setting, theme);
  const scene = atLocation(setting.scene);
  const communal = atLocation(setting.communal);
  const meeting = atLocation(setting.meeting);
  const eventActivity = /lantern/iu.test(theme)
    ? 'All’ingresso gli ospiti ricevono lanterne decorative numerate. Il personale chiede di accenderle quando comincerà l’intervento delle 21:00 e spiega che il numero serve a restituirle al banco corretto.'
    : /ballo|mascher|carnevale/iu.test(theme)
      ? 'Prima del primo ballo ciascuno ha indicato il proprio nome al banco e scelto una maschera. Il personale tiene gli inviti nominativi per le consegne di servizio.'
      : /natale|natalizi|vigilia/iu.test(theme)
        ? 'Ci sono cartoncini con gli auguri per gli ospiti e un biglietto da firmare per chi porterà i pacchi al banco alla fine della serata.'
        : /matrimoni|nozze/iu.test(theme)
          ? 'Prima del brindisi gli invitati lasciano una frase per gli sposi sul libro all’ingresso. Le carte di servizio sono state raccolte in una cartella a parte.'
          : '';
  const time = '20:50';
  const context = { setting, time };
  const cast: Person[] = Array.from({ length: count }, (_, index) => ({
    id: 'ospite-' + (index + 1),
    index,
    name: firstNames[(index + n % 12) % 12] + ' ' + surnames[(index + (n >>> 5) % 12) % 12],
    role: setting.roles[index],
    dossier: dossiers[index],
  }));
  const [culprit, ...innocents] = shuffle(cast, n ^ 0x9e3779b9);
  const witnesses = shuffle(innocents, n ^ 0xd1b54a35).slice(0, 3);
  const exclusions = new Map(innocents.map((person, index) =>
    [person.id, { anchor: index < 3, round: index < 3 ? structure.leadOrder[index] : (index + n) % 3 }]));
  const suspect = innocents.find(person => exclusions.get(person.id)?.round === 2)!;
  const compatible = (stage: number) => cast.filter(person => {
    const exclusion = exclusions.get(person.id);
    if (exclusion === undefined) return true;
    if (exclusion.round === stage) return false;
    return exclusion.anchor || exclusion.round > stage || !(structure.overlaps[stage] & (1 << exclusion.round));
  });
  const settingsVenue: CasePlan['venue'] = {
    phrase,
    communalLocationId: 'pubblico',
    sceneLocationId: 'scena',
    archiveLocationId: 'documenti',
    meetingLocationId: 'ritrovo',
    locations: [
      { id: 'pubblico', label: setting.communal, purpose: 'gli ospiti si presentano e ricevono il programma' },
      { id: 'scena', label: setting.scene, purpose: 'la vittima viene trovata senza vita' },
      { id: 'documenti', label: setting.archive, purpose: 'il personale conserva il materiale di servizio e i documenti' },
      { id: 'ritrovo', label: setting.meeting, purpose: 'gli ospiti si ritrovano dopo l’interruzione' },
    ],
  };
  const timeline: CasePlan['timeline'] = [
    { id: 'ritrovo', time: '20:30', locationId: 'pubblico', event: `Comincia ${setting.event}.` },
    { id: 'materiale', time: '20:42', locationId: 'scena', event: `Durante un trasferimento di materiale viene lasciato ${setting.trace}.` },
    { id: 'fatto', time, locationId: 'scena', event: `${setting.victim} muore dopo un’aggressione.` },
    { id: 'scoperta', time: '20:53', locationId: 'scena', event: 'Il personale trova la vittima e interrompe il programma.' },
    { id: 'annuncio', time: '21:00', locationId: 'pubblico', event: `Era previsto un intervento di ${setting.victim} su ${setting.disclosure}.` },
  ];
  const motive = {
    summary: `${culprit.name} voleva impedire che ${setting.victim} rendesse pubblico il suo coinvolgimento in questa irregolarità: ${setting.abuse}.`,
    benefit: `Se la comunicazione ufficiale fosse stata rinviata, ${culprit.name} avrebbe avuto il tempo di ${setting.benefit}.`,
  };
  const evidence: EvidenceClue[] = [];
  const addFact = (person: Person, round: Round, factId: string, title: string, body: string,
    type: EvidenceClue['type'], solutionLink: string, admissible?: Person[]): CaseFact => {
    const clueId = `${fingerprint}/${factId}`;
    const content = admissible
    ? `${body}\n\n${decisiveMarker}${admissible.map(entry => entry.name).join(', ')}.` : body;
    const organizerNote = type === 'decisive'
      ? 'Chiedi al destinatario di dare sia la fonte sia tutti i nomi. Ripeti i nomi ad alta voce dopo aver letto l’indizio.'
      : 'Consegna solo nel round indicato. Lascia al destinatario il tempo di portare l’indizio alla persona con cui vuole confrontarlo.';
    evidence.push({ id: clueId, title, round, recipients: [person.name], type, content, organizerNote, solutionLink });
    const fact: CaseFact = { id: factId, clueId, holderId: person.id, round, type, title, content };
    if (admissible) fact.compatibleParticipantIds = admissible.map(entry => entry.id);
    return fact;
  };
  const facts = cast.flatMap(person => rounds.map(round => {
    const index = round - 1;
    const stage = structure.stages[index];
    if (person === witnesses[index]) {
      return addFact(person, round, stage.id, stage.title, stage.observation(context), 'decisive', stage.deduction, compatible(index));
    }
    if (round === 2 && person === witnesses[0]) {
      return addFact(person, round, 'oggetto-contestato', 'Il nome sull’oggetto', `Nel luogo del delitto è stato trovato ${setting.trace}. Il nome indicato è ${suspect.name}. Il primo controllo da chi conduce l’indagine collega l’oggetto alla consegna ritirata da ${suspect.name} prima dell’apertura. Chiedi come è arrivato sulla scena e se qualcuno l’ha visto ancora addosso a chi lo aveva ritirato.`, 'red-herring', 'Prendi sul serio il legame con la scena. Per verificare l’ipotesi manca un orario di rilascio.');
    }
    if (round === 3 && person === witnesses[1]) {
      return addFact(person, round, 'oggetto-ricollocato', 'La consegna precedente', `Due addetti hanno trasferito il materiale per ${setting.traceContext} alle 20:42. La fotografia firmata da entrambi, scattata sul posto durante il trasferimento, mostra ${setting.trace} già sulla scena, con lo stesso segno visibile e il nome di ${suspect.name}. Il verbale del trasferimento attribuisce la consegna agli addetti, che avevano ritirato l’oggetto al banco. La fotografia spiega quando e come ha raggiunto il luogo, otto minuti prima dell’aggressione.`, 'corroborating', 'Chiudi la pista dell’oggetto per tutti al tavolo. Il nome inciso proviene da una consegna precedente.');
    }
    if (round === 3 && person === witnesses[0]) {
        return addFact(person, round, 'allegato-del-movente', 'L’allegato pronto per le 21:00', `All’intervento delle 21:00 era allegata una dichiarazione firmata da ${setting.victim}. Il documento individua in ${culprit.name} chi avrebbe tratto vantaggio dall’operazione contestata e descrive ${setting.abuse}. ${motive.benefit} La copia è stata rinvenuta dove erano conservati gli allegati, insieme al programma che conferma l’annuncio pubblico. I firmatari parlano dell’operazione e dei compensi; per ricostruire gli spostamenti ti rimandano alle testimonianze dell’indagine.`, 'corroborating', 'L’allegato mostra chi rischiava una perdita immediata. Presenta anche la sequenza delle tre prove per stabilire l’identità.');
    }
    const [label, body] = personalFindings[person.index][index];
    return addFact(person, round, `${person.id}-riscontro-${round}`, label, body, 'corroborating',
      'Usa il riscontro per chiarire il compito del personaggio e controllare la provenienza delle testimonianze.');
  }));
  const proof: CaseProof = { version: 1, steps: rounds.map(round => ({
    clueId: `${fingerprint}/${structure.stages[round - 1].id}`,
    round,
    compatibleNames: compatible(round - 1).map(person => person.name),
  })) };
  const title = `${setting.title} — ${theme}`;
  const locationBrief = `Il punto in cui gli ospiti si incontrano è ${setting.communal}. Da lì il passaggio interno raggiunge la scena, ${setting.scene}. Un accesso laterale porta ai documenti di servizio custoditi presso ${setting.archive}. Dopo l’interruzione il punto di ritrovo indicato dal personale è ${setting.meeting}.`;
  const participants: CaseParticipant[] = cast.map((person, index) => {
    const next = cast[(index + 1) % count];
    const previous = cast[(index + count - 1) % count];
    const secret = person === culprit
      ? `Sei la persona che ha aggredito ${setting.victim} alle ${time}. ${motive.summary} ${motive.benefit} ${person.dossier.secret}`
      : person.dossier.secret;
    const relationships = [
      { participantId: next.id, description: `${next.name} ha seguito il lavoro accanto al tuo. Sai che ${next.dossier.publicRole}. All’apertura hai chiesto a quella persona di confermare quando hai portato ${person.dossier.item}. Ti serve una risposta in privato per capire quanto del tuo problema puoi ammettere in pubblico.` },
      { participantId: previous.id, description: `${previous.name} ha già dovuto chiarire una versione con te. Sai che ${previous.dossier.publicRole}. Hai appuntato un’ora diversa da quella che ti ha dato. Proponi di confrontare ${person.dossier.item} e ${previous.dossier.item} prima che gli altri debbano scegliere a chi credere.` },
    ];
    return {
      id: person.id, name: person.name, role: person.role, secret, conflict: person === suspect
        ? `${person.dossier.conflict} Avevi inoltre chiesto a ${setting.victim} un rimborso per il materiale consegnato di persona. Avresti voluto discutere in privato la cifra prima dell’intervento pubblico.`
        : person.dossier.conflict, relationships,
      rounds: rounds.map(round => {
        const index = round - 1;
        const fact = facts.find(entry => entry.holderId === person.id && entry.round === round)!;
        const stage = structure.stages[index];
        const isHolder = person === witnesses[index];
        const target = isHolder ? [next, previous, cast[(person.index + 2) % count]][index] : witnesses[index];
        const goal = round === 1
          ? `Chiedi a ${target.name} di aiutarti a ${person.dossier.ask}. Segnate entrambi una fonte che il gruppo potrà interrogare di nuovo.`
          : round === 2
            ? `Proponi a ${target.name} di ${stage.ask}. Parti da «${fact.title}» e racconta come intendi ${person.dossier.ask}.`
            : `Invita ${target.name} a ${stage.ask} prima di scrivere l’accusa. Usa «${fact.title}» per dare al gruppo un riscontro di cui puoi spiegare la provenienza.`;
        const exchange = isHolder
          ? `Fai leggere a ${target.name} «${fact.title}» con tutti i nomi. Chiedi che ti restituisca a voce il criterio che rende quei nomi compatibili.`
          : `Offri a ${target.name} «${fact.title}». In cambio chiedi una domanda precisa con cui verificare la fonte del tuo indizio prima di condividerlo al tavolo.`;
        const reveal = isHolder
          ? `Puoi condividere «${fact.title}» per intero e chiedere che la sua fonte venga letta insieme all’elenco dei nomi.`
          : fact.id === 'oggetto-contestato'
            ? `Puoi dire che la traccia sulla scena porta il nome di ${suspect.name}. Domanda chi ha visto l’oggetto per ultimo prima di attribuirgli un significato.`
            : fact.id === 'oggetto-ricollocato'
              ? `Puoi riferire chi ha lasciato l’oggetto sulla scena e spiegare che la fotografia delle 20:42 chiude la pista.`
              : fact.id === 'allegato-del-movente'
                ? `Puoi leggere il nome di ${culprit.name} nell’allegato delle 21:00 e riferire quale beneficio è indicato nel documento.`
                : `Puoi mostrare ${person.dossier.item} e dire quale passaggio hai seguito di persona. Chiedi a chi era dall’altra parte del passaggio di aggiungere la sua versione.`;
        return { round, targetId: target.id, clueId: fact.clueId, goal, exchange, reveal };
      }),
    };
  });
  const characters: Character[] = cast.map((person, index) => {
    const participant = participants[index];
    const isCulprit = person === culprit;
    const roundInfo = (round: Round) => {
      const task = participant.rounds[round - 1];
      const sceneNotes = [
        `Ripensa al tuo ultimo compito prima dell’interruzione. Hai riconosciuto il luogo indicato sulla pianta: ${setting.scene}. Prima che il gruppo prenda una decisione sulla parola di qualcuno, annota il dettaglio per cui saresti disposto a firmare.`,
        `Tieni in vista gli appunti del primo round. Il personale ha distinto la scoperta delle 20:53 dai movimenti precedenti. Quando metti insieme due racconti, chiedi a chi parla quando è venuto a sapere il fatto che sta riferendo.`,
        `Porta al tavolo la fonte migliore che hai ottenuto da un altro ospite. Correggi a voce ciò che avevi sostenuto se la fonte di oggi dice qualcosa di diverso. Il gruppo deve poter ripetere il tuo ragionamento nel momento in cui consegnerà l’accusa.`,
      ];
      return [
        'Fatti che conosci: ' + sceneNotes[round - 1],
        'Cosa puoi rivelare: ' + task.reveal,
        'Obiettivo concreto: ' + task.goal,
        'Incontro e scambio: ' + task.exchange,
      ].join('\n\n');
    };
    return {
      name: person.name,
      isCulprit,
      initialDescription: `Sei ${person.name}. Stasera il tuo incarico è ${person.role}. Chi ha bisogno di chiarire il tuo lavoro sa dove trovarti. ${setting.atmosphere} Avevi previsto di approfittare della pausa prima dell’intervento di ${setting.victim} per fare una domanda in privato. Ora il personale invita tutti a ritrovarsi ${meeting}. Porta con te ${person.dossier.item}.\n\n${person.dossier.manner} Presentati raccontando il compito che ti ha portato qui e la persona con cui avresti dovuto chiarirlo. Se salta fuori una consegna, chiedi chi ha controllato la copia di servizio e quando. Puoi prendere un impegno al tavolo e cambiarlo quando avrai un fatto nuovo da spiegare.`,
      secretsAndMotives: `${participant.secret}\n\n${participant.conflict}\n\n${isCulprit
        ? `Racconta il tuo incarico e discuti le prove che arrivano nei tre round. Puoi spiegare come è nato il disaccordo con la vittima e tenere per te la ragione personale. Usa i documenti che ricevi per fare domande circostanziate agli altri.`
        : `Prima di parlarne con tutti, prova a ottenere il riscontro di una delle due persone che conosci meglio. La tua prima richiesta è ${person.dossier.ask}. Se il fatto mette in difficoltà quella persona, spiega che cosa sei pronto ad ammettere tu per primo.`}`,
      relationships: participant.relationships.map(relation => relation.description).join('\n\n'),
      opinionsOnOthers: cast.filter(other => other !== person).map(other => ({
        characterName: other.name,
        opinion: `Sai che ${other.dossier.publicRole}. ${[
          'Apprezzi che abbia un riferimento da dare quando qualcuno solleva un problema.',
          'Temi che, sotto pressione, riferisca anche cose chieste soltanto in privato.',
          'Ti sembra una buona persona da interpellare prima che le versioni si fissino.',
          'Vorresti capire quali decisioni si senta in grado di sostenere davanti a tutti.',
        ][(person.index + other.index) % 4]} Parlandoci, prova a ${other.dossier.ask}.`,
      })),
      round1Info: roundInfo(1),
      round2Info: roundInfo(2),
      round3Info: roundInfo(3),
    };
  });
  const result: StoryData = {
    title,
    casePlan: {
      version: 1, fingerprint, settingId: setting.id, structureId: structure.id, culpritId: culprit.id,
      venue: settingsVenue, timeline, motive, participants, facts,
      motiveClueId: `${fingerprint}/allegato-del-movente`,
      redHerringClueIds: [`${fingerprint}/oggetto-contestato`],
      redHerringResolutionClueId: `${fingerprint}/oggetto-ricollocato`,
    },
    proof,
    evidence,
    characters,
    commonDocument: {
      introduction: `L’evento «${theme}» si svolge ${phrase}. Sono le 20:30 e sta cominciando ${setting.event}. ${setting.atmosphere} ${eventActivity ? eventActivity + ' ' : ''}${setting.victim}, che ha seguito i preparativi, ha messo il proprio nome sul programma delle 21:00 accanto alla voce «${setting.disclosure}». Ha chiesto a tutto il personale di restare fino a quell’intervento. Gli invitati sanno che vuole leggere una dichiarazione in pubblico. Si aspettano domande su chi abbia deciso l’ordine dei lavori e su quali firme manchino ancora.\n\nAlle ${time} la conversazione si interrompe di colpo. Pochi minuti dopo, alle 20:53, il personale trova ${setting.victim} senza vita. Il luogo della scoperta è ${setting.scene}. Una parte degli ospiti stava aspettando ${communal}. Altri stavano finendo il proprio compito e avevano lasciato lì i materiali per l’annuncio. Il personale conserva ciò che trova e accompagna gli ospiti ${meeting}. Chi era presente racconta ciò che ricorda prima che i dettagli della serata comincino a mescolarsi.\n\nCominciate presentandovi con il vostro incarico pubblico e dicendo a chi intendevate parlare prima dell’annuncio. Nel primo round raccogliete osservazioni con una fonte. Nel secondo confrontate i nuovi riscontri con i primi e seguite la pista che si apre. Nel terzo avrete gli ultimi documenti per compilare l’accusa. Indicate chi ha aggredito la vittima, quale interesse aveva e quali informazioni vi hanno permesso di scegliere fra le persone che restavano in discussione. Potete tenere i vostri appunti insieme e chiedervi di rileggere una fonte quando le versioni divergono.`,
      crimeSceneMapDescription: `${locationBrief} L’ora di riferimento per i riscontri è quella del personale. Gli spazi si possono indicare sul foglio mentre si leggono i documenti al tavolo.`,
      characterOverviews: cast.map(person => `${person.name} — ${person.role}. Sai che ${person.dossier.publicRole}.`).join('\n\n'),
    },
    solution: {
      culprits: [culprit.name],
      motive: `${motive.summary} ${motive.benefit}`,
      how: `Alle ${time} ${culprit.name} ha incontrato ${setting.victim} ${scene} e l’ha aggredito. ${structure.incident(context)} Le prove dei tre round collegano la stessa persona al fatto da riscontri indipendenti.`,
      backstory: `${setting.victim} aveva raccolto gli allegati per ${setting.disclosure} e aveva fissato la lettura alle 21:00. ${motive.summary} Alle 20:42 due addetti avevano lasciato per conto del servizio ${setting.trace} ${scene}. L’oggetto portava il nome di ${suspect.name} da una consegna precedente. La fotografia datata e il verbale del movimento spostano quel passaggio prima dell’intervallo dell’aggressione.`,
      deductionChain: [
        ...structure.stages.map((stage, index) => `Round ${index + 1} — ${stage.title}. ${stage.deduction}`),
        `Il solo nome comune alle tre prove è ${culprit.name}. L’allegato delle 21:00 chiarisce quale beneficio temeva di perdere. La fotografia delle 20:42 chiude la pista dell’oggetto attribuito a ${suspect.name}.`,
      ],
    },
  };
  if (!verifyProof(result).valid) throw new Error('Il caso non ha superato la verifica delle prove.');
  return result;
}
