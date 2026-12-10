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
