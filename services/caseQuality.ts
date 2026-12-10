import type { StoryData } from '../types';
import { verifyProof } from './verifiedMystery.ts';

type CaseIssueCode = 'missing-plan' | 'cast' | 'public-spoiler' | 'opinions' | 'secrets' |
  'relationships' | 'round-objective' | 'clue-slots' | 'clue-projection' | 'motive' |
  'red-herring' | 'recovery' | 'timeline' | 'deduction' | 'length';

export interface CaseIssue {
  code: CaseIssueCode;
  subject?: string;
}

const rounds = [1, 2, 3] as const;
const normalize = (text: string) => text.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('it');
export const countCaseWords = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const unique = (values: string[]) => new Set(values.map(normalize)).size === values.length;
const components = ['Fatti che conosci:', 'Cosa puoi rivelare:', 'Obiettivo concreto:', 'Incontro e scambio:'];

/** Minimum visible prose per document, based on the public 4–12-player materials. */
export const caseWordFloors = (count: number) => ({
  opening: count === 4 ? 198 : count === 5 ? 155 : Math.round(155 + (count - 5) * 71 / 7),
  initial: count === 4 ? 256 : Math.round(311 + (count - 5) * 33 / 7),
  round: 97,
});

export function auditVerifiedCase(story: StoryData, expectedCount: number) {
  const issues: CaseIssue[] = [];
  const issue = (code: CaseIssueCode, subject?: string) => issues.push({ code, ...(subject ? { subject } : {}) });
  const plan = story.casePlan;
  if (!plan || plan.version !== 1) return { valid: false, issues: [{ code: 'missing-plan' as const }], remaining: [] };
  const proof = verifyProof(story);

  const { participants, facts } = plan;
  const byId = new Map(participants.map(person => [person.id, person]));
  const byClue = new Map(story.evidence.map(clue => [clue.id, clue]));
  const canonicalByClue = new Map(facts.map(fact => [fact.clueId, fact]));
  const names = participants.map(person => person.name);
  const culprit = byId.get(plan.culpritId);
  if (!culprit || participants.length !== expectedCount || story.characters.length !== expectedCount ||
      !unique(names) || byId.size !== participants.length || story.solution.culprits.length !== 1 ||
      story.solution.culprits[0] !== culprit.name || participants.some(person =>
        !story.characters.some(character => character.name === person.name && character.isCulprit === (person.id === plan.culpritId)))) {
    issue('cast');
  }
  const decisive = story.evidence.filter(clue => clue.type === 'decisive');
  const visibleLists = rounds.map(round => {
    const clue = decisive.find(clue => clue.round === round);
    const list = clue?.content.match(/Nomi compatibili con questo riscontro:\s*([^\n]+)\.$/u)?.[1];
    return list?.split(',').map(name => name.trim()) ?? [];
  });
  let candidates = names;
  const remaining = visibleLists.map(list => (candidates = candidates.filter(name => list.includes(name))));
  const allNeeded = rounds.every(omitted =>
    names.filter(name => visibleLists.every((list, index) => index + 1 === omitted || list.includes(name))).length > 1);
  if (!proof.valid || decisive.length !== rounds.length ||
      visibleLists.some(list => !unique(list) || list.some(name => !names.includes(name))) ||
      remaining[0].length <= 1 || remaining[1].length <= 1 || remaining[2].length !== 1 ||
      remaining[2][0] !== culprit?.name || !allNeeded || JSON.stringify(remaining) !== JSON.stringify(proof.remaining)) {
    issue('deduction');
  }

  const publicText = normalize([story.title, ...Object.values(story.commonDocument)].join(' '));
  if (/\b(?:il colpevole|la colpevole|l['’]assassin[oa]|l['’]aggressor[ea]) (?:è|era)(?=\s|[:.])/u.test(publicText) ||
      (culprit && normalize(story.solution.how).length > 25 && publicText.includes(normalize(story.solution.how)))) {
    issue('public-spoiler');
  }

  const locations = new Set(plan.venue.locations.map(location => location.id));
  const times = plan.timeline.map(event => event.time);
  if (locations.size !== plan.venue.locations.length || locations.size < 3 ||
      [plan.venue.communalLocationId, plan.venue.sceneLocationId, plan.venue.archiveLocationId, plan.venue.meetingLocationId].some(id => !locations.has(id)) ||
      plan.timeline.length < 3 || !unique(plan.timeline.map(event => event.id)) ||
      plan.timeline.some((event, index) => !locations.has(event.locationId) || !event.event.trim() ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(event.time) || (index > 0 && times[index - 1] > event.time))) {
    issue('timeline');
  }

  if (facts.length !== expectedCount * 3 || story.evidence.length !== expectedCount * 3 ||
      byClue.size !== story.evidence.length || canonicalByClue.size !== facts.length ||
      !unique(facts.map(fact => fact.id))) issue('clue-slots');
  if (!unique(story.evidence.map(clue => clue.content))) issue('clue-projection', 'duplicate-content');
  for (const fact of facts) {
    const clue = byClue.get(fact.clueId);
    if (!clue || clue.content !== fact.content || clue.title !== fact.title || clue.round !== fact.round ||
        clue.type !== fact.type || clue.recipients.length !== 1 || clue.recipients[0] !== byId.get(fact.holderId)?.name ||
        !clue.solutionLink.trim()) issue('clue-projection', fact.clueId);
    if (fact.type === 'decisive' && !clue?.organizerNote?.trim()) issue('recovery', fact.clueId);
  }

  const motiveClue = byClue.get(plan.motiveClueId);
  if (!culprit || !motiveClue || motiveClue.round !== 3 || motiveClue.type === 'red-herring' ||
      !motiveClue.content.includes(culprit.name) || !plan.motive.summary.trim() || !plan.motive.benefit.trim()) issue('motive');
  if (motiveClue && (publicText.includes(normalize(motiveClue.content)) ||
      story.evidence.some(clue => clue.round < 3 && normalize(clue.content).includes(normalize(motiveClue.content))))) issue('motive', 'early');
  if (!plan.redHerringClueIds.length || !unique(plan.redHerringClueIds) ||
      plan.redHerringClueIds.some(id => byClue.get(id)?.type !== 'red-herring' || byClue.get(id)?.round !== 2) ||
      byClue.get(plan.redHerringResolutionClueId)?.type !== 'corroborating' ||
      byClue.get(plan.redHerringResolutionClueId)?.round !== 3 || plan.redHerringResolutionClueId === plan.motiveClueId) issue('red-herring');

  if (!unique(participants.map(person => person.secret)) ||
      participants.some(person => !person.secret.trim() || !person.conflict.trim())) issue('secrets');
  const floors = caseWordFloors(expectedCount);
  if (countCaseWords(story.commonDocument.introduction) < floors.opening) issue('length', 'introduction');

  for (const person of participants) {
    const sheet = story.characters.find(character => character.name === person.name);
    if (!sheet) continue;
    const otherNames = new Set(names.filter(name => name !== person.name));
    const opinions = sheet.opinionsOnOthers;
    if (opinions.length !== expectedCount - 1 || !unique(opinions.map(entry => entry.characterName)) ||
        !unique(opinions.map(entry => entry.opinion)) || opinions.some(entry =>
          !otherNames.has(entry.characterName) || countCaseWords(entry.opinion) < 10)) issue('opinions', person.id);
    if (person.relationships.length < 2 || !unique(person.relationships.map(entry => entry.participantId)) ||
        person.relationships.some(entry => entry.participantId === person.id || !byId.has(entry.participantId) || !entry.description.trim())) {
      issue('relationships', person.id);
    }
    if (countCaseWords([sheet.initialDescription, sheet.relationships, sheet.secretsAndMotives,
      ...opinions.map(entry => entry.characterName + ' ' + entry.opinion)].join(' ')) < floors.initial) issue('length', person.id);
    if (person.rounds.length !== rounds.length || !unique(person.rounds.map(round => round.goal))) issue('round-objective', person.id);

    for (const round of rounds) {
      const task = person.rounds.find(entry => entry.round === round);
      const content = [sheet.round1Info, sheet.round2Info, sheet.round3Info][round - 1];
      const slots = facts.filter(fact => fact.holderId === person.id && fact.round === round);
      const subject = person.id + '.' + round;
      if (slots.length !== 1 || slots[0]?.clueId !== task?.clueId) issue('clue-slots', subject);
      const target = task && byId.get(task.targetId);
      if (!task || !target || task.targetId === person.id || !task.goal.trim() || !task.exchange.trim() || !task.reveal.trim() ||
          !components.every(component => content.includes(component)) ||
          !content.includes(target.name) || !content.includes(task.goal) || !content.includes(task.reveal) ||
          !content.includes(task.exchange)) {
        issue('round-objective', subject);
      }
      if (countCaseWords(content + ' ' + slots.map(fact => fact.title + ' ' + fact.content).join(' ')) < floors.round) issue('length', subject);
    }
  }
  return { valid: issues.length === 0, issues, remaining };
}
