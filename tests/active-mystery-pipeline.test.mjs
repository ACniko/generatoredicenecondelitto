import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

async function importBundled(path) {
  const { outputFiles } = await build({ entryPoints: [path], bundle: true, write: false, format: 'esm', platform: 'browser' });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
}
const { generateMurderMysteryStory } = await importBundled('services/adapter.ts');
const { validateCheckpoint } = await importBundled('services/generationStorage.ts');
const { readRecentCases, rememberCase } = await importBundled('services/caseHistory.ts');

test('active pipeline delivers verified fallback on quota and preserves the request metric', async () => {
  const fetchBefore = globalThis.fetch;
  const data = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
    },
  });
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return Response.json({ error: 'Quota', metadata: { attempts: [
      { status: 429, model: 'test-model', elapsedMs: 8, promptTokens: 50, completionTokens: 0, totalTokens: 50 },
    ] } }, { status: 429, headers: { 'Retry-After': '60' } });
  };
  try {
    let checkpoint;
    const story = await generateMurderMysteryStory(5, 'Una villa durante il concorso di pasticceria', {
      seed: 9, onCheckpoint(value) { checkpoint = value; },
    });
    assert.ok(story.casePlan);
    assert.equal(story.prose, undefined);
    assert.equal(story.evidence.length, 15);
    assert.equal(checkpoint.status, 'complete');
    assert.equal(validateCheckpoint(checkpoint), true);
    assert.equal(checkpoint.metrics.length, 1);
    assert.equal(checkpoint.metrics[0].totalTokens, 50);
    assert.equal(checkpoint.metrics[0].retryAfterSeconds, 60);
    assert.deepEqual(readRecentCases(), [story.casePlan.fingerprint]);
    const next = await generateMurderMysteryStory(5, 'Una villa durante il concorso di pasticceria', { seed: 9 });
    assert.notEqual(next.casePlan.fingerprint, story.casePlan.fingerprint);
    assert.equal(calls, 1, 'During cooldown the next case remains downloadable without spending another request');
  } finally {
    globalThis.fetch = fetchBefore;
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

test('case history is bounded and de-duplicated', () => {
  let stored;
  const storage = { getItem: () => stored ?? null, setItem: (_, value) => { stored = value; } };
  for (const fingerprint of ['a','b','c','d','e','f','c']) rememberCase(fingerprint, storage);
  assert.deepEqual(readRecentCases(storage), ['c', 'f', 'e', 'd', 'b']);
  stored = 'broken';
  assert.deepEqual(readRecentCases(storage), []);
});
