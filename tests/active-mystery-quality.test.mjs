import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVerifiedMystery } from '../services/verifiedMystery.ts';
import { auditVerifiedCase } from '../services/caseQuality.ts';

const themes = [
  'Ballo di primavera in villa', 'Enigma a bordo di un treno notturno',
  'Intrigo in una stazione spaziale futuristica', 'Festival delle lanterne',
];

test('256 cases pass the active audit and use materially different venues and investigations', () => {
  const venues = new Set();
  const structures = new Set();
  for (const [index, theme] of themes.entries()) for (let seed = 0; seed < 64; seed++) {
    const count = 4 + (index + seed) % 9;
    const story = generateVerifiedMystery(count, theme, seed);
    const audit = auditVerifiedCase(story, count);
    assert.deepEqual(audit.issues, [], `${theme}, ${count}, seed ${seed}`);
    venues.add(story.commonDocument.crimeSceneMapDescription);
    structures.add(story.casePlan.structureId);
    assert.ok(audit.remaining[0].length > 1 && audit.remaining[1].length > 1);
    assert.deepEqual(audit.remaining[2], story.solution.culprits);
  }
  assert.ok(venues.size >= 4);
  assert.ok(structures.size >= 6);
});

test('regenerating the same theme avoids the five most recent case structures', () => {
  const recentFingerprints = [];
  for (let i = 0; i < 13; i++) {
    const story = generateVerifiedMystery(5, themes[0], 11, { recentFingerprints });
    assert.ok(!recentFingerprints.includes(story.casePlan.fingerprint));
    recentFingerprints.push(story.casePlan.fingerprint);
    if (recentFingerprints.length > 5) recentFingerprints.shift();
  }
});

test('audit catches playable-material defects even when the answer key still matches', () => {
  const source = generateVerifiedMystery(5, themes[0], 9);
  const scenarios = [
    ['public-spoiler', (story) => { story.commonDocument.introduction += ' Il colpevole è ' + story.solution.culprits[0] + '.'; }],
    ['opinions', (story) => { story.characters[0].opinionsOnOthers.pop(); }],
    ['secrets', (story) => { story.casePlan.participants[0].secret = story.casePlan.participants[1].secret; }],
    ['clue-slots', (story) => { story.evidence.splice(story.evidence.findIndex(clue => clue.type !== 'decisive'), 1); }],
    ['motive', (story) => { story.casePlan.motiveClueId = 'non-existent'; }],
    ['recovery', (story) => { story.evidence.find(clue => clue.type === 'decisive').organizerNote = ''; }],
    ['round-objective', (story) => { story.casePlan.participants[0].rounds[0].targetId = 'non-existent'; }],
  ];
  for (const [expected, mutate] of scenarios) {
    const story = structuredClone(source);
    mutate(story);
    assert.ok(auditVerifiedCase(story, 5).issues.some(issue => issue.code === expected), expected);
  }
});
