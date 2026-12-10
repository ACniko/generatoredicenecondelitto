
import type { Character, EvidenceClue, StoryData } from '../types';
import { auditStoryQuality, STORY_CONTENT_LIMITS as L } from './storyQuality';
import { createGenerationRuntime } from './generationRuntime';
import type { GenerationOptions, GenerationRuntime } from './generationTypes';
import { canonicalSchema, CANONICAL_INSTRUCTIONS, outlineSchema, validateOutline, validateCanonical, type CanonicalOutline, type CanonicalPlan, type CanonicalCharacter } from './canonicalPlan';
import { arraySchema, objectSchema, stringSchema, structure, lengthIssue, words, validatedStage, StageRepairExhaustedError, type ValidationIssue, type Path, type Schema } from './fieldRepair';
import { characterSchema, clueSchema, verificationSchema } from './generationSchemas';

type CommonDraft = Omit<StoryData['commonDocument'], 'characterOverviews'> & { publicProfiles: Array<{ characterName: string; description: string }> };
const profileSchema = objectSchema({ characterName: stringSchema, description: stringSchema });
const commonDraftSchema = objectSchema({ introduction: stringSchema, crimeSceneMapDescription: stringSchema, publicProfiles: arraySchema(profileSchema) });
const solutionSchema = objectSchema({ culprits: arraySchema(stringSchema), motive: stringSchema, how: stringSchema, backstory: stringSchema, deductionChain: arraySchema(stringSchema) });
const evidenceSchema = objectSchema({ evidence: arraySchema(objectSchema({ ...clueSchema.properties, recipients: arraySchema(stringSchema) })) });
const WARNING = 'La storia completa è disponibile, ma la verifica narrativa automatica non è riuscita. L’organizzatore dovrebbe controllare indizi e soluzione prima della partita.';
const normalize = (s: string) => s.trim().normalize('NFC').toLocaleLowerCase('it');
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const issue = (path: Path, code: string, message: string, schema: Schema): ValidationIssue => ({ path, code, message, schema });
const exact = (value: unknown, expected: unknown, path: Path, schema: Schema) => equal(value, expected) ? [] : [issue(path, 'canonical_identity', `Il valore canonico richiesto è ${JSON.stringify(expected)}.`, schema)];
const prompt = (instructions: string, context: unknown, input: unknown) => `${instructions}\nCONTESTO:\n${JSON.stringify(context)}\nINPUT:\n${JSON.stringify(input)}`;
const BASE = `Scrivi in italiano naturale, concreto, senza ripetizioni. Rispetta esclusivamente i fatti canonici forniti e tutti i limiti di parole. Nessun nuovo fatto investigativo, prova o rapporto. Le informazioni pubbliche non rivelano colpevole, metodo o soluzione. Gli innocenti conoscono solo i fatti consentiti al loro round; non copiare note riservate. Restituisci solo JSON conforme allo schema.`;
const publicContext = (p: CanonicalPlan) => ({ title: p.title, victim: p.victim, setting: p.setting, publicIntroductionFacts: p.publicIntroductionFacts, publicSceneFacts: p.publicSceneFacts, cast: p.cast.map(c => ({ id: c.id, name: c.name, publicRole: c.publicRole, publicFacts: c.publicFacts })) });
function uniqueExpected<T>(items: T[], allowed: string[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter(item => { const identity = key(item); if (!allowed.includes(identity) || seen.has(identity)) return false; seen.add(identity); return true; });
}
const roundFields = ['round1Info', 'round2Info', 'round3Info'] as const;
const roundLabels = ['Fatti che conosci:', 'Cosa puoi rivelare:', 'Obiettivo concreto:', 'Informazione nuova:'];
function hasPlayableRound(text: string, name: string, plan: CanonicalPlan): boolean {
  const objective = text.match(/Obiettivo concreto:\s*([\s\S]*?)(?=Informazione nuova:|$)/u)?.[1] ?? '';
  return roundLabels.every(label => text.includes(label)) &&
    plan.cast.some(other => other.name !== name && normalize(objective).includes(normalize(other.name)));
}
function canonicalRound(original: string, character: CanonicalCharacter, round: number, plan: CanonicalPlan): string {
  if (typeof original !== 'string' || words(original) < L.roundInfo || hasPlayableRound(original, character.name, plan)) return original;
  return buildCanonicalRound(character, round, plan) || original;
}
function buildCanonicalRound(character: CanonicalCharacter, round: number, plan: CanonicalPlan): string {
  const facts = character.knowledgeByRound.find(entry => entry.round === round)?.facts;
  const clue = plan.clues.find(entry => entry.round === round && entry.recipientId === character.id);
  const partner = plan.cast.find(entry => entry.id === character.relationships[0]?.characterId && entry.id !== character.id)
    ?? plan.cast.find(entry => entry.id !== character.id);
  if (!facts?.length || !clue || !partner) return '';
  return [
    `Fatti che conosci: ${facts.join(' • ')}. Tieni distinto ciò che hai osservato dalle voci degli altri ospiti.`,
    'Cosa puoi rivelare: condividi un dettaglio verificabile con chi può confrontarlo con la propria versione dei fatti. Custodisci il resto finché non è utile al confronto.',
    `Obiettivo concreto: chiedi a ${partner.name} di confrontare le sue osservazioni con la tua prova e annota un punto di accordo o una discrepanza.`,
    `Informazione nuova: ${clue.fact}`,
  ].join('\n');
}
const ESSENTIAL_WARNING = 'Versione essenziale: le parti mancanti sono state preparate dai fatti e dagli indizi della trama. Prima di giocare, l’organizzatore può leggere la soluzione e adattare la presentazione.';
const canUseEssential = (error: unknown) =>
  error instanceof StageRepairExhaustedError || (error instanceof Error && error.name === 'GenerationPausedError');

function essentialCharacter(character: CanonicalCharacter, plan: CanonicalPlan): Character {
  const others = plan.cast.filter(other => other.id !== character.id);
  const known = new Map(character.relationships.map(relation => [relation.characterId, relation.fact]));
  const name = character.name;
  return {
    name,
    isCulprit: character.id === plan.culpritId,
    initialDescription: [character.publicRole, ...character.publicFacts].join(' • '),
    relationships: others.filter(other => known.has(other.id)).map(other => other.name + ': ' + known.get(other.id)).join('\\n'),
    secretsAndMotives: 'Segreto: ' + character.privateSecret + '\\nMovente: ' + character.motive + '\\nAlibi: ' + character.alibi + '\\nCiò che sai: ' + character.truth,
    round1Info: buildCanonicalRound(character, 1, plan),
    round2Info: buildCanonicalRound(character, 2, plan),
    round3Info: buildCanonicalRound(character, 3, plan),
    opinionsOnOthers: others.map(other => ({
      characterName: other.name,
      opinion: known.get(other.id) ?? 'Non hai ancora elementi per un giudizio. Chiedi a ' + other.name + ' che cosa ricorda del suo alibi.',
    })),
  };
}

function essentialClue(clue: CanonicalClue, plan: CanonicalPlan): EvidenceClue {
  const recipient = plan.cast.find(character => character.id === clue.recipientId)!;
  return {
    id: clue.id,
    title: 'Indizio ' + clue.id.replace(/^clue-/, ''),
    round: clue.round,
    type: clue.type,
    recipients: [recipient.name],
    content: clue.fact,
    solutionLink: 'Questa prova permette di dedurre il seguente passaggio: ' + clue.deduction,
    organizerNote: 'Consegna solo a ' + recipient.name + ' all’inizio del round ' + clue.round + '.',
  };
}

function normalizeCharacters(value: { characters: Character[] }, selected: CanonicalCharacter[], plan: CanonicalPlan) {
  if (!value || !Array.isArray(value.characters)) return value;
  return { characters: uniqueExpected(value.characters, selected.map(c => c.name), c => c?.name).map(c => {
    const character = selected.find(entry => entry.name === c.name)!;
    const updated = { ...c, opinionsOnOthers: Array.isArray(c.opinionsOnOthers)
      ? uniqueExpected(c.opinionsOnOthers, plan.cast.filter(p => p.name !== c.name).map(p => p.name), o => o?.characterName)
      : c.opinionsOnOthers };
    roundFields.forEach((field, index) => {
      updated[field] = canonicalRound(c[field], character, index + 1, plan);
    });
    return updated;
  }) };
}
function dependentStages(keys: string[], path: Path, plan: CanonicalPlan): string[] {
  const root = path[0];
  const result = new Set(['assembled_story', 'story_verification']);
  const add = (predicate: (key: string) => boolean) => keys.filter(predicate).forEach(key => result.add(key));
  const rendered = (key: string) => key === 'common_document' || key === 'solution' || key.startsWith('characters:') || key.startsWith('evidence:');
  if (root === 'cast' && typeof path[1] === 'number' && path.length > 2 && ['truth', 'privateSecret', 'motive', 'alibi', 'relationships', 'knowledgeByRound'].includes(String(path[2]))) {
    const id = plan.cast[path[1]]?.id;
    add(key => key.startsWith('characters:') && key.slice('characters:'.length).split(',').includes(id));
    if (path[2] === 'truth' || path[2] === 'alibi') result.add('solution');
  } else if (root === 'clues' && typeof path[1] === 'number' && path.length > 2 && !['id', 'recipientId'].includes(String(path[2]))) {
    const clue = plan.clues[path[1]];
    add(key => key.startsWith('evidence:') && key.slice('evidence:'.length).split(',').includes(clue.id));
    add(key => key.startsWith('characters:') && key.slice('characters:'.length).split(',').includes(clue.recipientId));
    result.add('solution');
  } else if (['culpritId', 'motive', 'method', 'backstory', 'timeline', 'deduction'].includes(String(root))) {
    add(key => rendered(key) && key !== 'common_document');
  } else add(rendered);
  return [...result];
}

function normalizeCommon(value: CommonDraft | StoryData['commonDocument'], plan: CanonicalPlan): CommonDraft {
  if (!value || typeof value !== 'object') return value as CommonDraft;
  const profiles = 'publicProfiles' in value ? value.publicProfiles : typeof value.characterOverviews === 'string' ? value.characterOverviews.split(/\r?\n\s*\r?\n/u).map(s => s.trim()).filter(Boolean).map((description, index) => ({ characterName: plan.cast.find(c => description.includes(c.name))?.name ?? plan.cast[index]?.name ?? '', description })) : [];
  return { introduction: value.introduction, crimeSceneMapDescription: value.crimeSceneMapDescription, publicProfiles: Array.isArray(profiles) ? uniqueExpected(profiles, plan.cast.map(c => c.name), p => p?.characterName) : profiles };
}
function validateCommon(value: CommonDraft, plan: CanonicalPlan): ValidationIssue[] {
  const issues = structure(value, commonDraftSchema);
  if (issues.length) return issues;
  issues.push(...lengthIssue(value, ['introduction'], L.commonIntroduction, L.commonIntroductionMax), ...lengthIssue(value, ['crimeSceneMapDescription'], L.crimeScene, L.crimeSceneMax));
  plan.cast.filter(c => !value.publicProfiles.some(p => p.characterName === c.name)).forEach((c, offset) => issues.push(issue(['publicProfiles', value.publicProfiles.length + offset], 'missing_public_profile', `Solo il profilo pubblico di ${c.name}, circa 27 parole, senza segreti, con nome completo nel testo.`, objectSchema({ characterName: { type: 'string', enum: [c.name] }, description: stringSchema }))));
  const profileWords = value.publicProfiles.map(profile => words(profile.description));
  const totalWords = profileWords.reduce((sum, count) => sum + count, 0);
  const targetWords = plan.cast.length * L.characterOverviewPerPlayer;
  const needsMoreText = totalWords < targetWords && value.publicProfiles.length === plan.cast.length;
  const shortest = profileWords.indexOf(Math.min(...profileWords));
  value.publicProfiles.forEach((profile, index) => {
    const minimum = needsMoreText && index === shortest
      ? Math.min(L.characterOverviewMaxPerPlayer, Math.max(L.characterOverviewPerPlayer, profileWords[index] + targetWords - totalWords))
      : L.characterOverviewPerPlayer - 3;
    issues.push(...lengthIssue(value, ['publicProfiles', index, 'description'], minimum, L.characterOverviewMaxPerPlayer));
    if (!profile.description.includes(profile.characterName)) issues.push(issue(['publicProfiles', index, 'description'], 'public_profile_name', `Profilo pubblico di circa 27 parole con il nome esatto ${profile.characterName}; solo fatti pubblici.`, stringSchema));
  });
  return issues;
}
function validateSolution(value: StoryData['solution'], plan: CanonicalPlan): ValidationIssue[] {
  const issues = structure(value, solutionSchema);
  if (issues.length) return issues;
  issues.push(...exact(value.culprits, [plan.cast.find(c => c.id === plan.culpritId)!.name], ['culprits'], solutionSchema.properties.culprits));
  for (const [field, min, max] of [['motive', L.motive, L.motiveMax], ['how', L.method, L.methodMax], ['backstory', L.backstory, L.backstoryMax]] as const) {
    issues.push(...lengthIssue(value, [field], min, max));
  }
  if (value.deductionChain.length < L.deductionSteps || value.deductionChain.length > L.deductionStepsMax) issues.push(issue(['deductionChain'], 'deduction_count', 'Richiesti 4–6 passaggi deduttivi canonici, circa 20 parole ciascuno.', solutionSchema.properties.deductionChain));
  value.deductionChain.forEach((_, i) => issues.push(...lengthIssue(value, ['deductionChain', i], L.deductionStep, L.deductionStepMax)));
  return issues;
}

function validateCharacters(value: { characters: Character[] }, selected: CanonicalCharacter[], plan: CanonicalPlan): ValidationIssue[] {
  const issues = structure(value, characterSchema);
  if (issues.length) return issues;
  const item = characterSchema.properties.characters.items, expected = selected.map(c => c.name);
  expected.filter(name => !value.characters.some(c => c.name === name)).forEach((name, offset) => issues.push(issue(['characters', value.characters.length + offset], 'missing_character', `Genera esclusivamente la scheda mancante di ${name}; isCulprit=${plan.cast.find(c => c.name === name)!.id === plan.culpritId}.`, { ...item, properties: { ...item.properties, name: { type: 'string', enum: [name] } } })));
  if (issues.length) return issues;
  if (value.characters.length !== selected.length || new Set(value.characters.map(c => c.name)).size !== selected.length || value.characters.some(c => !expected.includes(c.name))) return [issue(['characters'], 'cast', `Solo questi personaggi, una volta ciascuno: ${expected.join(', ')}.`, characterSchema.properties.characters)];
  value.characters.forEach((c, i) => {
    const path: Path = ['characters', i];
    issues.push(...exact(c.isCulprit, plan.cast.find(p => p.name === c.name)!.id === plan.culpritId, [...path, 'isCulprit'], { type: 'boolean' }));
    for (const [field, min, max] of [['initialDescription', L.initialDescription, L.initialDescriptionMax], ['relationships', L.relationships, L.relationshipsMax], ['secretsAndMotives', L.secretsAndMotives, L.secretsAndMotivesMax], ['round1Info', L.roundInfo, L.roundInfoMax], ['round2Info', L.roundInfo, L.roundInfoMax], ['round3Info', L.roundInfo, L.roundInfoMax]] as const) issues.push(...lengthIssue(value, [...path, field], min, max));
    for (const field of roundFields) {
      if (!hasPlayableRound(c[field], c.name, plan)) issues.push(issue([...path, field], 'round_sections', `Round di almeno 55 parole con le sezioni esatte Fatti che conosci:, Cosa puoi rivelare:, Obiettivo concreto:, Informazione nuova:. L'obiettivo nomina un altro partecipante e un'azione al tavolo.`, stringSchema));
    }
    const others = plan.cast.filter(other => other.name !== c.name);
    let missing = 0;
    for (const other of others) {
      const index = c.opinionsOnOthers.findIndex(o => o.characterName === other.name);
      if (index < 0) {
        issues.push(issue([...path, 'opinionsOnOthers', c.opinionsOnOthers.length + missing++], 'missing_opinion', `Solo l'opinione di ${c.name} su ${other.name}: circa 16 parole, nome esatto.`, objectSchema({ characterName: { type: 'string', enum: [other.name] }, opinion: stringSchema })));
        continue;
      }
      issues.push(...lengthIssue(value, [...path, 'opinionsOnOthers', index, 'opinion'], L.opinionMin, L.opinionMax));
    }
    if (c.opinionsOnOthers.some(o => !others.some(other => other.name === o.characterName)) || new Set(c.opinionsOnOthers.map(o => o.characterName)).size !== c.opinionsOnOthers.length) issues.push(issue([...path, 'opinionsOnOthers'], 'opinion_targets', `Un'opinione distinta di circa 16 parole per ciascuno: ${others.map(o => o.name).join(', ')}.`, item.properties.opinionsOnOthers));
  });
  return issues;
}
function validateEvidence(value: { evidence: EvidenceClue[] }, selected: CanonicalPlan['clues'], plan: CanonicalPlan): ValidationIssue[] {
  const issues = structure(value, evidenceSchema);
  if (issues.length) return issues;
  selected.filter(clue => !value.evidence.some(c => c.id === clue.id)).forEach((clue, offset) => issues.push(issue(['evidence', value.evidence.length + offset], 'missing_clue', `Genera solo l'indizio ${clue.id}.`, { ...evidenceSchema.properties.evidence.items, properties: { ...evidenceSchema.properties.evidence.items.properties, id: { type: 'string', enum: [clue.id] } } })));
  if (issues.length) return issues;
  if (value.evidence.length !== selected.length || new Set(value.evidence.map(c => c.id)).size !== selected.length || value.evidence.some(c => !selected.some(p => p.id === c.id))) return [issue(['evidence'], 'clue_ids', `Solo gli ID ${selected.map(c => c.id).join(', ')}.`, evidenceSchema.properties.evidence)];
  value.evidence.forEach((c, i) => {
    const fact = selected.find(p => p.id === c.id)!;
    for (const field of ['round', 'type'] as const) issues.push(...exact(c[field], fact[field], ['evidence', i, field], { ...evidenceSchema.properties.evidence.items.properties[field], enum: [fact[field]] }));
    issues.push(...exact(c.recipients, [plan.cast.find(p => p.id === fact.recipientId)!.name], ['evidence', i, 'recipients'], arraySchema(stringSchema)));
    for (const [field, min, max] of [['content', L.clue, L.clueMax], ['solutionLink', L.clueSolutionLink, L.clueSolutionLinkMax], ['organizerNote', L.clueOrganizerNote, L.clueOrganizerNoteMax]] as const) issues.push(...lengthIssue(value, ['evidence', i, field], min, max));
    if (c.type === 'decisive' && !/(?:dimostr|colleg|deduc|esclud|conferm|identific|prov|rivel|mostr)/iu.test(c.solutionLink)) issues.push(issue(['evidence', i, 'solutionLink'], 'deductive_link', 'Spiega in circa 16 parole quale deduzione concreta questa prova dimostra o conferma.', stringSchema));
  });
  return issues;
}

type CanonicalClue = CanonicalPlan['clues'][number];
type ClueText = Pick<CanonicalClue, 'id' | 'fact' | 'deduction'>;
const clueTextSchema = objectSchema({ id: stringSchema, fact: stringSchema, deduction: stringSchema });
const clueBatchSchema = objectSchema({ clues: arraySchema(clueTextSchema) });

function normalizeOutline(outline: CanonicalOutline): CanonicalOutline {
  if (!outline || !Array.isArray(outline.cast)) return outline;
  const cast = outline.cast.filter(character => typeof character?.id === 'string' && typeof character?.name === 'string');
  const ids = cast.map(character => character.id);
  const reference = (value: string) => typeof value === 'string'
    ? cast.find(character => normalize(character.id) === normalize(value) || normalize(character.name) === normalize(value))?.id ?? value
    : value;
  return { ...outline, cast: outline.cast.map(character => {
    if (!Array.isArray(character?.relationships)) return character;
    const valid = character.relationships
      .filter(relation => typeof relation?.fact === 'string' && relation.fact.trim())
      .map(relation => ({ ...relation, characterId: reference(relation.characterId) }));
    return { ...character, relationships: uniqueExpected(valid, ids.filter(id => id !== character.id), relation => relation.characterId).slice(0, 3) };
  }) };
}

async function generateCanonicalPlan(runtime: GenerationRuntime, playerCount: number, theme: string): Promise<CanonicalPlan> {
  const old = runtime.getStage<CanonicalPlan>('canonical_plan');
  const input = { playerCount, theme };
  if (old?.value?.clues?.length === playerCount * 3 && !runtime.getStage('canonical_outline')) {
    return validatedStage(runtime, 'canonical_plan', 'canonical_plan', '', canonicalSchema,
      (plan: CanonicalPlan) => validateCanonical(plan, playerCount), input,
      (path, plan) => runtime.invalidateStages(dependentStages(Object.keys(runtime.checkpoint.stages), path, plan)));
  }
  const outline = await validatedStage(runtime, 'canonical_outline', 'canonical_plan',
    prompt(CANONICAL_INSTRUCTIONS, {}, input), outlineSchema,
    (value: CanonicalOutline) => validateOutline(value, playerCount), input,
    () => runtime.invalidateStages(Object.keys(runtime.checkpoint.stages).filter(key => key !== 'canonical_outline')), normalizeOutline);

  const innocentIds = outline.cast.filter(character => character.id !== outline.culpritId).map(character => character.id);
  const slots = outline.cast.flatMap((character, index) => ([1, 2, 3] as const).map(round => ({
    id: 'clue-' + index + '-' + round,
    recipientId: character.id,
    round,
    type: (character.id === innocentIds[round - 1] ? 'decisive' : round === 2 ? 'red-herring' : 'corroborating') as CanonicalClue['type'],
  })));
  const decisiveSlots = slots.filter(slot => slot.type === 'decisive').sort((a, b) => a.round - b.round);
  const deduction = outline.deduction.map(({ fact }, index, steps) => ({
    fact,
    clueIds: [decisiveSlots[Math.floor(index * decisiveSlots.length / steps.length)].id],
  }));
  runtime.progress('canonical_clues', 'Preparazione degli indizi per i tre round.');
  const clues: CanonicalClue[] = [];
  for (let offset = 0; offset < slots.length; offset += 4) {
    const group = slots.slice(offset, offset + 4);
    const context = {
      cast: outline.cast.map(({ id, name }) => ({ id, name })),
      recipients: outline.cast.filter(character => group.some(slot => slot.recipientId === character.id)),
      timeline: outline.timeline, culpritId: outline.culpritId, victim: outline.victim,
      motive: outline.motive, method: outline.method, deduction,
    };
    const batch = await validatedStage(runtime, 'canonical-clues:' + group.map(slot => slot.id).join(','), 'canonical_clues',
      prompt('Per ciascuno slot scrivi una prova osservabile e la sua deduzione in italiano, una frase breve per campo. Usa gli ID esatti. Gli indizi decisivi dimostrano i passi collegati al proprio ID, senza spoiler anticipati. I depistaggi devono poter essere scartati. Conserva cronologia e conoscenze dei destinatari.', context, { slots: group }),
      clueBatchSchema, (value: { clues: ClueText[] }) => {
        const issues = structure(value, clueBatchSchema);
        if (issues.length) return issues;
        return group.filter(slot => !value.clues.some(clue => clue.id === slot.id)).map((slot, index) =>
          issue(['clues', value.clues.length + index], 'missing_canonical_clue',
            'Genera solo la prova per questo slot: ' + JSON.stringify(slot),
            objectSchema({ ...clueTextSchema.properties, id: { type: 'string', enum: [slot.id] } })));
      }, { ...context, slots: group }, undefined, value =>
        value && Array.isArray(value.clues) ? { clues: uniqueExpected(value.clues, group.map(slot => slot.id), clue => clue?.id) } : value);
    for (const slot of group) {
      const { fact, deduction: inference } = batch.clues.find(clue => clue.id === slot.id)!;
      clues.push({ ...slot, fact, deduction: inference });
    }
  }
  const plan = { ...outline, clues, deduction };
  runtime.saveStage('canonical_plan', plan, true);
  return plan;
}

export async function generateMurderMysteryStory(playerCount: number, theme: string, options: GenerationOptions = {}): Promise<StoryData> {
  if (!Number.isInteger(playerCount) || playerCount < 4 || playerCount > 12) throw new Error('Scegli un numero di partecipanti compreso tra 4 e 12.');
  if (!theme?.trim()) throw new Error('Scegli un tema prima di generare la storia.');
  const runtime = createGenerationRuntime(playerCount, theme.trim(), options);
  try {
    runtime.progress('canonical_plan', 'Progettazione dei fatti e della cronologia.');
    const plan = await generateCanonicalPlan(runtime, playerCount, theme.trim());
    const commonContext = publicContext(plan);
    const deductionClues = new Set(plan.deduction.flatMap(step => step.clueIds));
    const solutionContext = {
      title: plan.title, setting: plan.setting, victim: plan.victim,
      culpritId: plan.culpritId, motive: plan.motive, method: plan.method,
      backstory: plan.backstory, timeline: plan.timeline, deduction: plan.deduction,
      cast: plan.cast.map(({ id, name, truth, alibi }) => ({ id, name, truth, alibi })),
      clues: plan.clues.filter(clue => deductionClues.has(clue.id)).map(({ id, fact }) => ({ id, fact })),
    };
    runtime.progress('common_document', 'Scrittura del documento comune e della soluzione.');
    const commonDraft = await validatedStage<CommonDraft>(runtime, 'common_document', 'common_document', prompt(`${BASE} Introduction: circa 125 parole per spiegare occasione, vittima e scoperta. CrimeSceneMapDescription: circa 115 parole, con luoghi, accessi e oggetti coerenti. publicProfiles contiene una voce per ogni partecipante: characterName è il nome esatto, description è un paragrafo pubblico di circa 27 parole che include quel nome.`, commonContext, {}), commonDraftSchema, v => validateCommon(v, plan), commonContext, undefined, v => normalizeCommon(v, plan));
    const commonDocument: StoryData['commonDocument'] = { introduction: commonDraft.introduction, crimeSceneMapDescription: commonDraft.crimeSceneMapDescription, characterOverviews: plan.cast.map(c => commonDraft.publicProfiles.find(p => p.characterName === c.name)!.description).join('\n\n') };
    const solution = await validatedStage<StoryData['solution']>(runtime, 'solution', 'solution', prompt(`${BASE} Dossier riservato all'organizzatore: culprits contiene il nome dell'unico colpevole. Movente e metodo: circa 70 parole ciascuno. Retroscena: circa 110 parole. deductionChain: riprendi esattamente il numero di passaggi nella deduzione canonica, circa 20 parole per passaggio. Cita gli ID degli indizi associati nel contesto.`, solutionContext, {}), solutionSchema, v => validateSolution(v, plan), solutionContext);
    const characters: Character[] = [], evidence: EvidenceClue[] = [], tasks: Array<() => Promise<void>> = [];
    let completed = 0;
    let essential = false;
    const finishWithExistingFacts = () => {
      essential = true;
      runtime.progress('character_batch', 'Preparazione dei materiali con i fatti già disponibili.', completed);
    };
    const cardBatchSize = playerCount > 8 ? 1 : 2;
    for (let i = 0; i < plan.cast.length; i += cardBatchSize) {
      const selected = plan.cast.slice(i, i + cardBatchSize), key = `characters:${selected.map(c => c.id).join(',')}`;
      const context = { cast: commonContext.cast.map(({ id, name }) => ({ id, name })), culpritId: plan.culpritId, title: plan.title, selectedClues: plan.clues.filter(clue => selected.some(c => c.id === clue.recipientId)) };
      tasks.push(async () => {
        const batch = await validatedStage<{ characters: Character[] }>(runtime, key, 'character_batch', prompt(`${BASE} Genera solo i personaggi selezionati. isCulprit deriva dall'ID canonico. initialDescription pubblica circa 65 parole; relationships e secretsAndMotives circa 80 parole ciascuno. Ogni round circa 70 parole con una frase concreta per ciascuna delle quattro sezioni. Evita di ripetere indizi e obiettivi dei round precedenti. Ogni round include esattamente le etichette Fatti che conosci:, Cosa puoi rivelare:, Obiettivo concreto:, Informazione nuova:. L'obiettivo nomina un altro personaggio e un'azione realizzabile al tavolo. Le conoscenze seguono knowledgeByRound. opinionsOnOthers: una opinione distinta di circa 16 parole per ciascun altro partecipante del cast, con nomi esatti.`, context, { selected }), characterSchema, v => validateCharacters(v, selected, plan), { ...context, selected }, undefined, v => normalizeCharacters(v, selected, plan));
        characters.push(...batch.characters); completed += selected.length;
        runtime.progress('character_batch', 'Schede personaggio conservate.', completed);
      });
    }
    for (let i = 0; i < plan.clues.length; i += 4) {
      const selected = plan.clues.slice(i, i + 4), key = `evidence:${selected.map(c => c.id).join(',')}`;
      const context = { cast: commonContext.cast.map(({ id, name }) => ({ id, name })), title: plan.title };
      tasks.push(async () => {
        const batch = await validatedStage<{ evidence: EvidenceClue[] }>(runtime, key, 'evidence_batch', prompt(`${BASE} Genera solo gli indizi selezionati, preservando ID, round, type e destinatario (nome dal cast). content circa 27 parole con un fatto verificabile; solutionLink circa 16 parole spiega cosa dimostra; organizerNote riservata circa 12 parole. Non rivelare note o soluzione nel testo distribuibile.`, context, { selected }), evidenceSchema, v => validateEvidence(v, selected, plan), { ...context, selected }, undefined, v => v && Array.isArray(v.evidence) ? { evidence: uniqueExpected(v.evidence, selected.map(c => c.id), c => c?.id) } : v);
        evidence.push(...batch.evidence);
        runtime.progress('evidence_batch', 'Indizi conservati.', completed);
      });
    }
    try {
      for (const task of tasks) await task();
    } catch (error) {
      runtime.assertActive();
      if (!canUseEssential(error)) throw error;
      finishWithExistingFacts();
      for (let i = 0; i < plan.cast.length; i += cardBatchSize) {
        const selected = plan.cast.slice(i, i + cardBatchSize);
        const saved = runtime.getStage<{ characters: Character[] }>('characters:' + selected.map(character => character.id).join(','));
        for (const character of selected) {
          if (characters.some(card => card.name === character.name)) continue;
          const accepted = saved?.value?.characters?.find(card => card?.name === character.name);
          characters.push(accepted && !validateCharacters({ characters: [accepted] }, [character], plan).length
            ? accepted : essentialCharacter(character, plan));
        }
      }
      for (let i = 0; i < plan.clues.length; i += 4) {
        const selected = plan.clues.slice(i, i + 4);
        const saved = runtime.getStage<{ evidence: EvidenceClue[] }>('evidence:' + selected.map(clue => clue.id).join(','));
        for (const clue of selected) {
          if (evidence.some(item => item.id === clue.id)) continue;
          const accepted = saved?.value?.evidence?.find(item => item?.id === clue.id);
          evidence.push(accepted && !validateEvidence({ evidence: [accepted] }, [clue], plan).length ? accepted : essentialClue(clue, plan));
        }
      }
    }
    runtime.assertActive();
    let story: StoryData = { title: plan.title, commonDocument, solution, characters: plan.cast.map(c => characters.find(v => v.name === c.name)!), evidence: plan.clues.map(c => evidence.find(v => v.id === c.id)!) };
    if (essential) story = { ...story, edition: 'essential', verificationWarning: ESSENTIAL_WARNING };
    const audit = auditStoryQuality(story, playerCount);
    if (!audit.valid) throw new Error(`La storia non supera i controlli di completezza: ${audit.errors.slice(0, 3).join(' ')} Il lavoro è conservato.`);
    runtime.saveStage('assembled_story', story, true);
    if (essential) return runtime.complete(story);
    runtime.progress('story_verification', 'Verifica della storia completa.', completed);
    try {
      const stored = runtime.getStage<{ approved: boolean; summary: string; issues: string[]; warnings: string[] }>('story_verification');
      const report = stored?.validated && !structure(stored.value, verificationSchema).length ? stored.value : await runtime.requestJson<{ approved: boolean; summary: string; issues: string[]; warnings: string[] }>(prompt(`Esamina questo piano e gli indizi come revisore indipendente. Confronta cronologia, alibi e orari, relazioni, round, indizi, destinatari, soluzione e deduzione. Controlla assenza di spoiler pubblici e nelle schede degli innocenti, deducibilità da indizi ottenibili, depistaggi spiegabili, coerenza dei nomi e rapporti. Non riscrivere la storia. approved=true solo senza contraddizioni sostanziali; issues bloccanti e warnings facoltative citano nomi e indizi.`, { timeline: plan.timeline, cast: commonContext.cast, victim: plan.victim }, { playerCount, culpritId: plan.culpritId, deduction: plan.deduction, publicFacts: plan.publicIntroductionFacts, clues: plan.clues, alibis: plan.cast.map(({ id, alibi }) => ({ id, alibi })) }), 'story_verification', verificationSchema, 0.1, '/api/verify');
      runtime.saveStage('story_verification', report, false);
      if (structure(report, verificationSchema).length) throw new Error('Rapporto di verifica incompleto.');
      runtime.saveStage('story_verification', report, true);
      runtime.assertActive();
      if (!report.approved || report.issues.length) story = { ...story, verificationWarning: `${WARNING} Esito: ${[...report.issues, report.summary].filter(Boolean).join(' ')}` };
      else if (report.warnings.length) story = { ...story, verificationWarning: `La storia è stata verificata; l’organizzatore può valutare queste note: ${report.warnings.join(' ')}` };
    } catch (error) {
      runtime.assertActive();
      if (error instanceof Error && error.name === 'AbortError') throw error;
      story = { ...story, verificationWarning: WARNING };
    }
    return runtime.complete(story);
  } catch (error) { runtime.pause(error); throw error; }
}
