import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVerifiedMystery, verifyProof } from '../services/verifiedMystery.ts';
import { applyNarrative } from '../services/narrativeEnrichment.ts';

test('AI character writing enriches each named opinion but cannot replace evidence or solution', () => {
  const story = generateVerifiedMystery(5, 'Festival delle lanterne', 10);
  const a = story.characters[0], b = story.characters[1];
  const text = 'Preferisce ascoltare prima di parlare. Apprezza le persone che spiegano i propri dubbi con calma e cerca di mettere a proprio agio chi resta in disparte.';
  const opinion = 'Ti incuriosisce la sua riservatezza. Quando vi trovate a parlare, preferisci cominciare con una domanda aperta e ascoltare la risposta.';
  const result = applyNarrative(story, { cards: { p0: { profile: text, relationships: text, privateNotes: text, opinions: { p1: opinion } } }, solution: { culprits: [b.name] }, evidence: [] });
  assert.match(result.characters[0].initialDescription, /Preferisce ascoltare/u);
  assert.equal(result.characters[0].opinionsOnOthers.find(item => item.characterName === b.name).opinion, opinion);
  assert.deepEqual(result.evidence,story.evidence);
  assert.deepEqual(result.solution,story.solution);
  assert.equal(result.characters[0].round1Info, a.round1Info);
  assert.equal(verifyProof(result).valid,true);
});

test('rejects invented incident details and retains the original named opinions', () => {
  const story = generateVerifiedMystery(5, 'Festival delle lanterne', 10);
  const fake = 'Alle 20:00 hai visto una prova nascosta e conosci il nome del colpevole della serata.';
  const result = applyNarrative(story, { cards: { p0: { profile: fake, opinions: { p1: fake } } } });
  assert.equal(result,story);
});

test('drops prose addressed to the wrong character without discarding valid role notes', () => {
  const story = generateVerifiedMystery(5, 'Festival delle lanterne', 10);
  const [owner, other] = story.characters;
  const wrong = `Tu, ${other.name.split(' ')[0]}, cerca una persona con cui parlare in disparte. Inizia con una domanda aperta e ascolta con molta calma la risposta.`;
  const valid = 'Prenditi il tempo di ascoltare con calma e usa domande aperte per portare nella conversazione chi sta ancora ai margini.';
  const result = applyNarrative(story, { cards: { p0: { relationships: wrong, privateNotes: valid } } });
  assert.equal(result.characters[0].relationships, owner.relationships);
  assert.match(result.characters[0].secretsAndMotives, /Prenditi il tempo/u);
});
