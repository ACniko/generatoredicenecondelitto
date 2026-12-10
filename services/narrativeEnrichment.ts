import type { StoryData } from '../types';

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;

function characterText(value: unknown, min: number, max: number): string | undefined {
  if (typeof value !== 'string') return;
  const text = value.trim().replace(/\s+/g, ' ');
  const length = text.split(' ').length;
  // Only portrait and subjective relationship prose. Event details stay in the case data.
  if (length < min || length > max || /[0-9<>\\]|(?:\b(?:omicidio|delitto|assassino|alibi|colpevole|arma|vittima|tesserino|verbale|fotogramma|prova|prove|testamento|truffa|corridoio|aggressore|frode|chiave|indizio|indizi|movente|cadavere)\b)/iu.test(text)) return;
  return text;
}

export function applyNarrative(story: StoryData, response: unknown): StoryData {
  const root = record(response);
  const cards = record(root?.cards);
  if (!cards) return story;
  let changed = false;
  const characters = story.characters.map((character, i) => {
    const card = record(cards['p' + i]);
    if (!card) return character;
    const profile = characterText(card.profile, 18, 54);
    const relationships = characterText(card.relationships, 18, 54);
    const privateNotes = characterText(card.privateNotes, 16, 44);
    const supplied = record(card.opinions);
    const opinionsOnOthers = character.opinionsOnOthers.map(opinion => {
      const other = story.characters.findIndex(candidate => candidate.name === opinion.characterName);
      const rewritten = characterText(supplied?.['p' + other], 12, 35);
      if (!rewritten) return opinion;
      changed = true;
      return { ...opinion, opinion: rewritten };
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
  const atmosphere = characterText(root?.atmosphere, 15, 47);
  if (!changed && !atmosphere) return story;
  return {
    ...story,
    prose: 'ai',
    characters,
    commonDocument: {
      ...story.commonDocument,
      introduction: [story.commonDocument.introduction, atmosphere].filter(Boolean).join('\n\n'),
    },
  };
}

const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const text = { type: 'string' };
const paragraphPrompt = 'Scrivi in italiano con frasi diverse. Aggiungi soltanto personalità, atteggiamenti sociali, esitazioni e punti di vista soggettivi per un gioco di ruolo da un’ora. Non aggiungere avvenimenti, orari, luoghi, relazioni familiari, prove, accuse, ruoli nuovi o fatti investigativi. Non indovinare chi sia il colpevole. Segui gli ID dello schema, senza scriverli nella prosa. Profilo e relazioni 25–42 parole per campo, note private 20–32 parole su come interpretare il ruolo, opinioni 16–25 parole ciascuna e distinte. Atmosfera 20–32 parole di impressioni sensoriali per l’inizio della serata, senza azioni o indizi.';

export async function enrichNarrative(story: StoryData, theme: string, signal?: AbortSignal, onBatch?: (story: StoryData) => void): Promise<StoryData> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 23000);
  const abort = () => timeout.abort(signal?.reason);
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const cast = story.characters.map((character, i) => ({
    id: 'p' + i, name: character.name, role: character.initialDescription.split('. ')[0],
  }));
  let enriched = story;
  try {
    for (let offset = 0; offset < cast.length; offset += 3) {
      // Additional atmospheres would repeat the introduction.
      const selected = cast.slice(offset, offset + 3);
      const cards = object(Object.fromEntries(selected.map(member => [member.id, object({
        profile: text, relationships: text, privateNotes: text,
        opinions: object(Object.fromEntries(cast.filter(other => other !== member).map(other => [other.id, text]))),
      })])));
      const schema = object(offset === 0 ? { cards, atmosphere: text } : { cards });
      const response = await fetch('/api/generate', {
        method: 'POST', signal: timeout.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase: 'narrative_enrichment',
          prompt: paragraphPrompt + '\n' + JSON.stringify({ theme, cast, selected: selected.map(member => member.id) }),
          response_format: { type: 'json_schema', json_schema: { name: 'case_portraits', strict: true, schema } },
        }),
      });
      if (!response.ok) break;
      const data = await response.json();
      if (typeof data.content !== 'string') break;
      enriched = applyNarrative(enriched, JSON.parse(data.content));
      onBatch?.(enriched);
    }
    return enriched;
  } catch {
    return enriched;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
