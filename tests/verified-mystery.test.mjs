import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVerifiedMystery, verifyProof } from '../services/verifiedMystery.ts';
test('every cast size keeps multiple suspects until round three and one proven culprit at the end', () => {
  for (let count = 4; count <= 12; count++) for (let seed = 0; seed < 18; seed++) {
    const story = generateVerifiedMystery(count, 'Festival delle lanterne', seed);
    assert.equal(story.characters.length, count);
    assert.equal(story.evidence.length, count * 3);
    const proof = verifyProof(story);
    assert.equal(proof.valid, true);
    assert.ok(proof.remaining[0].length > 1 && proof.remaining[1].length > 1);
    assert.deepEqual(proof.remaining[2], story.solution.culprits);
    assert.equal(new Set(story.evidence.filter(c=>c.type === 'decisive').map(c=>c.recipients[0])).size, 3);
  }
});
test('a missing player-visible proof invalidates the case', () => {
  const story = generateVerifiedMystery(5, 'Villa', 13);
  story.evidence = story.evidence.filter(clue => clue.id !== story.proof.steps[2].clueId);
  assert.equal(verifyProof(story).valid, false);
});
test('the selected setting is preserved across random seeds', () => {
  for (let seed = 0; seed < 8; seed++) {
    assert.match(generateVerifiedMystery(5, 'Mistero in villa vittoriana', seed).commonDocument.introduction, /si svolge in una villa vittoriana/);
    assert.match(generateVerifiedMystery(5, 'Enigma a bordo di un treno notturno', seed).commonDocument.introduction, /si svolge a bordo di un treno notturno/);
    assert.match(generateVerifiedMystery(5, 'Intrigo in una stazione spaziale futuristica', seed).commonDocument.introduction, /si svolge in una stazione spaziale/);
  }
});
