import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVerifiedMystery, verifyProof } from '../services/verifiedMystery.ts';
import { applyNarrative, enrichNarrative } from '../services/narrativeEnrichment.ts';
import handler from '../api/generate.js';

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

test('rejects violence and references to hidden records while retaining atmosphere', () => {
  const story = generateVerifiedMystery(5, 'Festival delle lanterne', 10);
  const invented = [
    'La musica si interrompe di colpo e tutti si voltano verso il luogo dove hanno visto il sangue sulle piastrelle bianche.',
    'La musica si interrompe mentre gli ospiti si chiedono chi sia stato ucciso e quale persona sia stata coinvolta quella sera.',
    'Il pavimento scricchiola e alla fine tutti vengono a sapere che una cartella riservata conservava il nome giusto da pronunciare.',
  ];
  for (const atmosphere of invented) assert.equal(applyNarrative(story, { cards: {}, atmosphere }), story);
  const ambience = 'La cera profuma di miele, mentre dietro i vetri appannati le lanterne mandano riflessi arancioni sui nastri tesi fra le sedie.';
  assert.match(applyNarrative(story, { atmosphere: ambience }).commonDocument.introduction, /La cera profuma di miele/u);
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

const profile = 'Preferisce ascoltare prima di parlare e lascia che siano gli altri a riempire il silenzio quando la conversazione si fa difficile.';
const privateNotes = 'Quando il discorso si irrigidisce, rallenta il tono e chiedi al tuo interlocutore quale parte del suo lavoro preferisce.';
const opinion = 'Ti incuriosisce la sua riservatezza. Parti da una domanda aperta e ascolta con attenzione.';

function reply(content, status = 200, headers = {}) {
  return new Response(JSON.stringify(content), { status, headers });
}

function narrativeReply(content) {
  return reply({
    content: JSON.stringify(content),
    metadata: { promptTokens: 25, completionTokens: 32, totalTokens: 57, reasoningTokens: 7 },
  });
}

function fillNarrative(schema, value = profile) {
  if (schema.type === 'string') return value;
  return Object.fromEntries(Object.entries(schema.properties).map(([field, child]) =>
    [field, fillNarrative(child, field === 'privateNotes' ? privateNotes : field === 'opinions' ? opinion : value)]));
}

test('bounds requests and asks for one supplementary opinion per player', async t => {
  const story = generateVerifiedMystery(12, 'Festival delle lanterne', 10);
  const requests = [];
  const attempts = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const body = JSON.parse(init.body);
    requests.push(body);
    return narrativeReply(fillNarrative(body.response_format.json_schema.schema));
  });
  const result = await enrichNarrative(story, 'Festival delle lanterne', undefined, undefined, {
    maxRequests: 2, maxCompletionTokens: 2000, onAttempt: attempt => attempts.push(attempt),
  });
  assert.equal(requests.length, 2);
  assert.ok(requests.reduce((sum, item) => sum + item.maxCompletionTokens, 0) <= 2000);
  const requestedCards = requests.flatMap(request => Object.entries(request.response_format.json_schema.schema.properties.cards.properties));
  for (const [id, schema] of requestedCards) {
    assert.equal(Object.keys(schema.properties.opinions.properties).length, 1);
    const index = Number(id.slice(1));
    const enriched = result.characters[index];
    assert.match(enriched.initialDescription, /Preferisce ascoltare/u);
    const original = story.characters[index].opinionsOnOthers;
    assert.ok(original.every((item, i) => enriched.opinionsOnOthers[i].opinion.startsWith(item.opinion)));
    assert.equal(enriched.opinionsOnOthers.filter((item, i) => item.opinion !== original[i].opinion).length, 1);
  }
  assert.equal(attempts.length, 2);
  assert.ok(attempts.every(attempt => attempt.status === 200 && attempt.totalTokens === 57 && attempt.reasoningTokens === 7));
});

test('a malformed batch gets one single-field repair and leaves a complete story', async t => {
  const story = generateVerifiedMystery(5, 'Festival delle lanterne', 10);
  const requests = [];
  const attempts = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const body = JSON.parse(init.body);
    requests.push(body);
    if (requests.length === 1) return reply({ content: '{', metadata: { completionTokens: 43 } });
    return narrativeReply(fillNarrative(body.response_format.json_schema.schema));
  });
  const result = await enrichNarrative(story, 'Festival delle lanterne', undefined, undefined, { onAttempt: attempt => attempts.push(attempt) });
  const repairs = requests.filter(request => request.narrativeScope === 'repair');
  assert.equal(repairs.length, 1);
  const countFields = schema => schema.type === 'string' ? 1 : Object.values(schema.properties).reduce((sum, child) => sum + countFields(child), 0);
  assert.equal(countFields(repairs[0].response_format.json_schema.schema), 1);
  assert.equal(attempts[0].completionTokens, 43);
  assert.equal(attempts[0].contentStatus, 'malformed');
  assert.equal(verifyProof(result).valid, true);
});

test('one invalid opinion is repaired after the full twelve-player pass', async t => {
  const story = generateVerifiedMystery(12, 'Festival delle lanterne', 10);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const body = JSON.parse(init.body);
    requests.push(body);
    const content = fillNarrative(body.response_format.json_schema.schema);
    if (requests.length === 1) content.cards.p0.opinions.p1 = 'Alle 20:00 hai visto una prova nascosta vicino al tavolo.';
    return narrativeReply(content);
  });
  const result = await enrichNarrative(story, 'Festival delle lanterne');
  assert.equal(requests.length, 5);
  assert.ok(requests.reduce((sum, item) => sum + item.maxCompletionTokens, 0) <= 3650);
  assert.deepEqual(fillNarrative(requests.at(-1).response_format.json_schema.schema), { cards: { p0: { opinions: { p1: opinion } } } });
  assert.match(result.characters[0].opinionsOnOthers.find(item => item.characterName === result.characters[1].name).opinion, /Ti incuriosisce la sua riservatezza/u);
  assert.ok(result.characters.every(character => character.initialDescription.includes(profile)));
});

test('quota stops enrichment immediately and preserves the earlier accepted batches', async t => {
  const story = generateVerifiedMystery(9, 'Festival delle lanterne', 10);
  let requests = 0;
  const attempts = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    if (++requests === 2) return reply({ metadata: { reasoningTokens: 9 } }, 429, { 'Retry-After': '288' });
    const body = JSON.parse(init.body);
    return narrativeReply(fillNarrative(body.response_format.json_schema.schema));
  });
  const result = await enrichNarrative(story, 'Festival delle lanterne', undefined, undefined, { onAttempt: attempt => attempts.push(attempt) });
  assert.equal(requests, 2);
  assert.equal(attempts[1].retryAfterSeconds, 288);
  assert.equal(attempts[1].reasoningTokens, 9);
  assert.match(result.characters[0].initialDescription, /Preferisce ascoltare/u);
  assert.equal(result.characters[8].initialDescription, story.characters[8].initialDescription);
  const cooled = await enrichNarrative(story, 'Festival delle lanterne', undefined, undefined, { cooldownUntil: Date.now() + 5000 });
  assert.equal(cooled, story);
  assert.equal(requests, 2);
});

test('an unfinished provider response cannot exceed the overall writing deadline', async t => {
  const story = generateVerifiedMystery(5, 'Festival delle lanterne', 10);
  const attempts = [];
  t.mock.method(globalThis, 'fetch', async () => new Promise(() => {}));
  const start = performance.now();
  const result = await enrichNarrative(story, 'Festival delle lanterne', undefined, undefined, {
    maxDurationMs: 25, onAttempt: attempt => attempts.push(attempt),
  });
  assert.equal(result, story);
  assert.ok(performance.now() - start < 750);
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].status, 'timeout');
});

async function serveNarrative(t, body, complete) {
  const oldKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = 'test';
  t.after(() => {
    if (oldKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = oldKey;
  });
  class TestProvider {
    chat = { completions: { create: complete } };
  }
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
  };
  await handler({ method: 'POST', body: { prompt: 'Scrivi un profilo.', phase: 'narrative_enrichment', ...body } }, res, { GroqClient: TestProvider });
  return res;
}

test('scoped requests enforce server caps and relay quota without an automatic provider retry', async t => {
  const calls = [];
  const res = await serveNarrative(t, {
    narrativeScope: 'repair', batchSize: 1, maxCompletionTokens: 99999, timeoutMs: 50000,
  }, async request => {
    calls.push(request);
    throw Object.assign(new Error('rate limited'), { status: 429, headers: new Headers({ 'Retry-After': '31' }) });
  });
  assert.equal(res.statusCode, 429);
  assert.equal(res.headers['Retry-After'], '31');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].max_completion_tokens <= 256);
  assert.equal(res.body.metadata.attempts.length, 1);
  assert.equal(res.body.metadata.attempts[0].status, 429);
});

test('scoped multi-card requests use a compact JSON example and preserve the client field contract', async t => {
  const res = await serveNarrative(t, {
    narrativeScope: 'cards', batchSize: 2, maxCompletionTokens: 600, timeoutMs: 4000,
    response_format: { type: 'json_schema', json_schema: {
      schema: { type: 'object', properties: { cards: { type: 'object', properties: {
        p0: { type: 'object', properties: { profile: { type: 'string' } } },
        p1: { type: 'object', properties: { opinions: { type: 'object', properties: { p0: { type: 'string' } } } } },
      } } } },
    } },
  }, async request => {
    assert.deepEqual(request.response_format, { type: 'json_object' });
    assert.match(request.messages[1].content, /"cards":\{"p0":\{"profile":""\},"p1":\{"opinions":\{"p0":""\}\}\}/u);
    return { choices: [{ message: { content: '{}' }, finish_reason: 'stop' }] };
  });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.metadata.scope, 'cards');
});

test('legacy provider fallback reports the costs and status of both attempts', async t => {
  const res = await serveNarrative(t, {}, async request => {
    if (request.model === 'openai/gpt-oss-20b') {
      throw Object.assign(new Error('json_validate_failed'), {
        status: 400,
        response: { data: { usage: { prompt_tokens: 10, total_tokens: 16, completion_tokens_details: { reasoning_tokens: 2 } } } },
      });
    }
    return {
      choices: [{ message: { content: '{}' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 17, total_tokens: 40, completion_tokens_details: { reasoning_tokens: 8 } },
    };
  });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.metadata.promptTokens, 27);
  assert.equal(res.body.metadata.totalTokens, 56);
  assert.equal(res.body.metadata.reasoningTokens, 10);
  assert.deepEqual(res.body.metadata.attempts.map(({ status, totalTokens }) => [status, totalTokens]), [[400, 16], [200, 40]]);
  assert.ok(res.body.metadata.attempts.every(({ elapsedMs }) => elapsedMs >= 0));
});
