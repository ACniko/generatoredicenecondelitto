import type { StoryData } from '../types';

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
const incidentLanguage = /[0-9<>\\]|\b(?:uccis|uccid|assassin|aggress|colpevol|cadaver|sanguin)|\b(?:omicidio|delitto|arma|armi|sangue|alibi|vittima|tesserin[oi]|verbal[ei]|fotogramm[ai]|registrazion[ei]|filmat[oi]|ripres[ae]|prov[ae]|testament[oi]|truff[ae]|corridoi[oi]|frod[ei]|chiav[ei]|indizi[oi]|movent[ei])\b/iu;
const storedMaterial = /\b(?:cartell[ae]|document[oi]|fascicol[oi]|registr[oi]|sched[ae]|material[ei]|allegat[oi]|file|archivi[oi])\b[^.!?]{0,80}\b(?:riservat|confidenzial|custodit|conservat|nascost|occultat)|\b(?:custodisc|conserv|nascond|ha nascosto|ha occultato)\p{L}*[^.!?]{0,80}\b(?:cartell[ae]|document[oi]|fascicol[oi]|registr[oi]|sched[ae]|material[ei]|allegat[oi]|file|archivi[oi])\b/iu;

function characterText(value: unknown, min: number, max: number): string | undefined {
  if (typeof value !== 'string') return;
  const text = value.trim().replace(/\s+/g, ' ');
  const length = text.split(' ').length;
  // Only portrait and subjective relationship prose. Event details stay in the case data.
  if (length < min || length > max || incidentLanguage.test(text) || storedMaterial.test(text)) return;
  return text;
}

function secondPersonText(value: unknown, min: number, max: number, castNames: string[]): string | undefined {
  const text = characterText(value, min, max);
  if (!text) return;
  const opening = text.replace(/^(?:tu|car[oa])[, ]+|^[«"'“]+/iu, '').toLocaleLowerCase('it');
  const addressesNamedCharacter = castNames.some(name => {
    const fullName = name.toLocaleLowerCase('it');
    const firstName = fullName.split(' ')[0];
    return [fullName, firstName].some(form => opening.startsWith(form) && /^[,!:]/.test(opening.slice(form.length)));
  });
  if (!addressesNamedCharacter) return text;
}

const fieldLength = { atmosphere: [15, 85], tension: [20, 85], profile: [18, 78], relationships: [18, 78], privateNotes: [16, 65], opinions: [12, 47] } as const;
type NarrativeField = keyof typeof fieldLength;

function narrativeText(field: NarrativeField, value: unknown, castNames: string[], owner?: string) {
  const [min, max] = fieldLength[field];
  if (field === 'relationships' || field === 'privateNotes' || field === 'opinions') return secondPersonText(value, min, max, castNames);
  const text = characterText(value, min, max);
  if (field !== 'profile' || !text || castNames.every(name => name === owner ||
    !text.toLocaleLowerCase('it').includes(name.toLocaleLowerCase('it')))) return text;
}

export function applyNarrative(story: StoryData, response: unknown, appendOpinions = false): StoryData {
  const root = record(response);
  const cards = record(root?.cards);
  if (!root) return story;
  let changed = false;
  const castNames = story.characters.map(character => character.name);
  const characters = story.characters.map((character, i) => {
    const card = record(cards?.['p' + i]);
    if (!card) return character;
    const profile = narrativeText('profile', card.profile, castNames, character.name);
    const relationships = narrativeText('relationships', card.relationships, castNames);
    const privateNotes = narrativeText('privateNotes', card.privateNotes, castNames);
    const supplied = record(card.opinions);
    const opinionsOnOthers = character.opinionsOnOthers.map(opinion => {
      const other = story.characters.findIndex(candidate => candidate.name === opinion.characterName);
      const rewritten = narrativeText('opinions', supplied?.['p' + other], castNames);
      if (!rewritten) return opinion;
      changed = true;
      return { ...opinion, opinion: appendOpinions ? opinion.opinion + ' ' + rewritten : rewritten };
    });
    if (profile || relationships || privateNotes) changed = true;
    return {
      ...character,
      initialDescription: [character.initialDescription, profile].filter(Boolean).join('\n\n'),
      relationships: [character.relationships, relationships].filter(Boolean).join('\n\n'),
      secretsAndMotives: [character.secretsAndMotives, privateNotes].filter(Boolean).join('\n\n'),
      opinionsOnOthers,
    };
  });
  const opening = [
    narrativeText('atmosphere', root.atmosphere, castNames),
    narrativeText('tension', root.tension, castNames),
  ].filter(Boolean);
  if (!changed && !opening.length) return story;
  return {
    ...story,
    prose: 'ai',
    characters,
    commonDocument: {
      ...story.commonDocument,
      introduction: [story.commonDocument.introduction, ...opening].join('\n\n'),
    },
  };
}

const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const text = { type: 'string' };
const instructions: Record<NarrativeField, string> = {
  atmosphere: 'Atmosfera (20–28 parole): due dettagli sensoriali adatti all’ambientazione.',
  tension: 'Tensione (23–30 parole): un contrasto sociale fra le attese e il clima attuale, con un invito a interpretare il proprio ruolo.',
  profile: 'Profilo (20–27 parole): in terza persona, una cadenza o un’abitudine riconoscibile nel mestiere.',
  relationships: 'Relazioni (20–27 parole): in seconda persona, suggerisci come coinvolgere il referente indicato, citandolo per nome.',
  privateNotes: 'Nota privata (18–24 parole): in seconda persona, un gesto e una breve battuta da recitare.',
  opinions: 'Opinione (14–20 parole): in seconda persona, un’impressione e una domanda adatta al mestiere del referente.',
};
type NarrativeStage = 'opening' | 'cards' | 'repair';
type NarrativeTarget = { field: NarrativeField; card?: string; other?: string };
type ProviderAttempt = {
  model?: string; status: number; elapsedMs: number; maxCompletionTokens?: number;
  promptTokens?: number; completionTokens?: number; totalTokens?: number;
  cachedTokens?: number; reasoningTokens?: number; requestId?: string; finishReason?: string;
};
export type NarrativeAttempt = Omit<ProviderAttempt, 'status'> & {
  phase: 'narrative_enrichment'; stage: NarrativeStage;
  status: number | 'timeout' | 'aborted' | 'network';
  maxCompletionTokens: number; retryAfterSeconds?: number; attempts?: ProviderAttempt[];
  reasoningEffort?: string; serverElapsedMs?: number;
  contentStatus?: 'valid' | 'partial' | 'malformed' | 'unavailable';
};
export type NarrativeOptions = {
  maxDurationMs?: number; maxRequests?: number; maxCompletionTokens?: number;
  cooldownUntil?: number; onAttempt?: (attempt: NarrativeAttempt) => void;
};

const limits = { durationMs: 15000, requests: 5, completionTokens: 3650, batchSize: 3, requestMs: 6000 };
const phaseBudget = { opening: 1080, cards: [405, 600, 790], repair: 200 };
const cardFields = ['profile', 'relationships', 'privateNotes', 'opinions'] as const;
const tokenFields = ['promptTokens', 'completionTokens', 'totalTokens', 'cachedTokens', 'reasoningTokens'] as const;

function bounded(value: number | undefined, maximum: number): number {
  return Number.isFinite(value) && value !== undefined ? Math.max(0, Math.min(Math.floor(value), maximum)) : maximum;
}

function scopedSchema(targets: NarrativeTarget[]) {
  const tree: Record<string, unknown> = {};
  const cards: Record<string, Record<string, unknown>> = {};
  for (const { field, card, other } of targets) {
    if (!card) tree[field] = text;
    else {
      const target = cards[card] ??= {};
      target[field] = other ? object({ [other]: text }) : text;
    }
  }
  if (Object.keys(cards).length) {
    tree.cards = object(Object.fromEntries(Object.entries(cards).map(([id, fields]) => [id, object(fields)])));
  }
  return object(tree);
}

function retrySeconds(header: string | null, value: unknown): number {
  const seconds = Number(header ?? value ?? 15);
  if (Number.isFinite(seconds)) return Math.max(1, Math.ceil(seconds));
  const retryAt = header && Date.parse(header);
  return typeof retryAt === 'number' && Number.isFinite(retryAt) ? Math.max(1, Math.ceil((retryAt - Date.now()) / 1000)) : 15;
}

function readUsage(metric: NarrativeAttempt, metadata: Record<string, unknown> | undefined) {
  if (!metadata) return;
  for (const key of tokenFields) {
    const value = metadata[key];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) metric[key] = value;
  }
  for (const key of ['model', 'requestId', 'finishReason', 'reasoningEffort'] as const) {
    const value = metadata[key];
    if (typeof value === 'string') metric[key] = value;
  }
  if (typeof metadata.elapsedMs === 'number') metric.serverElapsedMs = metadata.elapsedMs;
  if (Array.isArray(metadata.attempts)) metric.attempts = metadata.attempts as ProviderAttempt[];
}

export async function enrichNarrative(story: StoryData, theme: string, signal?: AbortSignal, onBatch?: (story: StoryData) => void, options: NarrativeOptions = {}): Promise<StoryData> {
  const durationMs = bounded(options.maxDurationMs, limits.durationMs);
  let requestsLeft = bounded(options.maxRequests, limits.requests);
  let tokensLeft = bounded(options.maxCompletionTokens, limits.completionTokens);
  if (!durationMs || signal?.aborted || (options.cooldownUntil ?? 0) > Date.now()) return story;
  const deadline = performance.now() + durationMs;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), durationMs);
  const abort = () => controller.abort(signal?.reason);
  signal?.addEventListener('abort', abort, { once: true });
  let release = () => {};
  const interruption = new Promise<never>((_, reject) => {
    release = () => reject(controller.signal.reason);
    controller.signal.addEventListener('abort', release, { once: true });
  });
  const publicRoles = new Map(story.casePlan?.participants.map(person => [person.name, person.role]));
  const cast = story.characters.map((character, i) => ({
    id: 'p' + i,
    name: character.name,
    role: (publicRoles.get(character.name) ?? character.initialDescription.match(/\bcome ([^.\n]+)/u)?.[1] ?? '').slice(0, 100),
  }));
  const castNames = cast.map(person => person.name);
  let enriched = story;
  let repair: NarrativeTarget | undefined;

  const request = async (stage: NarrativeStage, targets: NarrativeTarget[], references: Map<string, string>) => {
    const remaining = Math.floor(deadline - performance.now());
    const selected = new Set(targets.flatMap(target => target.card ? [target.card] : []));
    const maxCompletionTokens = stage === 'cards' ? phaseBudget.cards[selected.size - 1] : phaseBudget[stage];
    if (controller.signal.aborted || remaining <= 0 || !requestsLeft || tokensLeft < maxCompletionTokens) return false;
    requestsLeft--;
    tokensLeft -= maxCompletionTokens;
    const members = new Set(selected);
    const needsReferent = new Set(targets.flatMap(({ card, field }) => card && (field === 'relationships' || field === 'opinions') ? [card] : []));
    for (const id of needsReferent) {
      const other = references.get(id);
      if (other) members.add(other);
    }
    const venue = story.casePlan?.venue;
    const needsLocation = targets.some(({ field }) => field === 'atmosphere' || field === 'tension');
    const context = {
      tema: theme.slice(0, 160), ambientazione: venue?.phrase ?? story.casePlan?.settingId,
      salaPubblica: needsLocation ? venue?.locations.find(location => location.id === venue.communalLocationId)?.label : undefined,
      cast: cast.filter(person => members.has(person.id)).map(person => [person.id, person.name, person.role]),
      referenti: Object.fromEntries([...references].filter(([id]) => needsReferent.has(id))),
    };
    const prompt = [
      'Italiano vivace per una cena con delitto. Aggiungi stile, gesti o impressioni. Evita fatti nuovi, violenza, materiale riservato, indizi, ruoli o parentele. Usa solo luoghi indicati e non scrivere gli ID nella prosa.',
      ...[...new Set(targets.map(target => target.field))].map(field => instructions[field]),
      JSON.stringify(context),
    ].join('\n');
    const metric: NarrativeAttempt = {
      phase: 'narrative_enrichment', stage, status: 'network', elapsedMs: 0, maxCompletionTokens,
    };
    const started = performance.now();
    try {
      const response = await Promise.race([fetch('/api/generate', {
        method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase: metric.phase, narrativeScope: stage, batchSize: Math.max(1, selected.size), maxCompletionTokens,
          timeoutMs: Math.min(limits.requestMs, remaining), prompt,
          response_format: { type: 'json_schema', json_schema: { name: 'case_portraits', strict: true, schema: scopedSchema(targets) } },
        }),
      }), interruption]);
      metric.status = response.status;
      const data = record(await Promise.race([response.json(), interruption]).catch(error => {
        if (controller.signal.aborted) throw error;
      }));
      readUsage(metric, record(data?.metadata));
      if (response.status === 429) metric.retryAfterSeconds = retrySeconds(response.headers.get('Retry-After'), data?.retryAfterSeconds);
      if (!response.ok) {
        metric.contentStatus = 'unavailable';
        if (response.status === 502 && stage !== 'repair' && (data?.retryable === true || metric.finishReason === 'length')) repair ??= targets[0];
        return response.status === 502;
      }
      let payload: Record<string, unknown> | undefined;
      try { payload = record(typeof data?.content === 'string' ? JSON.parse(data.content) : undefined); } catch { /* Handled as malformed. */ }
      const accepted: Record<string, unknown> = {};
      let valid = 0;
      for (const target of targets) {
        const { card, field, other } = target;
        const source = card ? record(record(payload?.cards)?.[card]) : payload;
        const value = other ? record(source?.[field])?.[other] : source?.[field];
        const prose = narrativeText(field, value, castNames, card && cast[Number(card.slice(1))]?.name);
        if (!prose) {
          if (stage !== 'repair') repair ??= target;
          continue;
        }
        valid++;
        if (!card) accepted[field] = prose;
        else {
          const output = (accepted.cards ??= {}) as Record<string, Record<string, unknown>>;
          (output[card] ??= {})[field] = other ? { [other]: prose } : prose;
        }
      }
      metric.contentStatus = valid === targets.length ? 'valid' : valid > 0 ? 'partial' : 'malformed';
      if (valid) {
        enriched = applyNarrative(enriched, accepted, true);
        onBatch?.(enriched);
      }
      return true;
    } catch {
      metric.status = signal?.aborted ? 'aborted' : controller.signal.aborted ? 'timeout' : 'network';
      return false;
    } finally {
      metric.elapsedMs = Math.max(0, performance.now() - started);
      options.onAttempt?.(metric);
    }
  };

  try {
    const references = new Map(cast.flatMap((person, i) => cast.length > 1 ? [[person.id, cast[(i + 1) % cast.length].id]] : []));
    for (let offset = 0; offset < cast.length; offset += limits.batchSize) {
      const stage = offset === 0 ? 'opening' : 'cards';
      const targets: NarrativeTarget[] = cast.slice(offset, offset + limits.batchSize).flatMap(({ id }) =>
        cardFields.filter(field => field !== 'opinions' || references.has(id)).map(field =>
          ({ field, card: id, other: field === 'opinions' ? references.get(id) : undefined })));
      if (stage === 'opening') targets.unshift({ field: 'atmosphere' }, { field: 'tension' });
      if (!await request(stage, targets, references)) return enriched;
    }
    if (repair) await request('repair', [repair], references);
    return enriched;
  } finally {
    clearTimeout(timer);
    controller.signal.removeEventListener('abort', release);
    signal?.removeEventListener('abort', abort);
  }
}
