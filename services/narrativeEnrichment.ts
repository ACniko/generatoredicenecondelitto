import type { StoryData } from '../types';

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;

function characterText(value: unknown, min: number, max: number): string | undefined {
  if (typeof value !== 'string') return;
  const text = value.trim().replace(/\s+/g, ' ');
  const length = text.split(' ').length;
  // Only portrait and subjective relationship prose. Event details stay in the case data.
  if (length < min || length > max || /[0-9<>\\]|(?:\b(?:omicidio|delitto|assassino|alibi|colpevole|arma|vittima|tesserino|verbale|fotogramma|registrazioni|filmato|ripresa|prova|prove|testamento|truffa|corridoio|aggressore|frode|chiave|indizio|indizi|movente|cadavere)\b)/iu.test(text)) return;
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

export function applyNarrative(story: StoryData, response: unknown): StoryData {
  const root = record(response);
  const cards = record(root?.cards);
  if (!cards) return story;
  let changed = false;
  const castNames = story.characters.map(character => character.name);
  const characters = story.characters.map((character, i) => {
    const card = record(cards['p' + i]);
    if (!card) return character;
    const portrait = characterText(card.profile, 18, 78);
    const profile = portrait && castNames.every(name => name === character.name ||
      !portrait.toLocaleLowerCase('it').includes(name.toLocaleLowerCase('it'))) ? portrait : undefined;
    const relationships = secondPersonText(card.relationships, 18, 78, castNames);
    const privateNotes = secondPersonText(card.privateNotes, 16, 65, castNames);
    const supplied = record(card.opinions);
    const opinionsOnOthers = character.opinionsOnOthers.map(opinion => {
      const other = story.characters.findIndex(candidate => candidate.name === opinion.characterName);
      const rewritten = secondPersonText(supplied?.['p' + other], 12, 47, castNames);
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
  const opening = [
    characterText(root?.atmosphere, 15, 85),
    characterText(root?.tension, 20, 85),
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
const paragraphPrompt = `Scrivi in italiano con frasi diverse. Aggiungi soltanto personalità, atteggiamenti sociali, esitazioni e punti di vista soggettivi per un gioco di ruolo da un’ora. Non aggiungere avvenimenti, orari, luoghi, relazioni familiari, prove, accuse, ruoli nuovi o fatti investigativi. Non indovinare chi sia il colpevole. Segui gli ID dello schema, senza scriverli nella prosa. Scrivi il profilo pubblico in terza persona, con abitudini o modi di parlare legati al tema e alla professione (45–65 parole). Ogni scheda appartiene solo alla persona indicata dalla chiave corrispondente in cards. Scrivi relazioni e note private in seconda persona, senza mai rivolgerti al lettore per nome e senza attribuirgli il ruolo di altri personaggi. Nelle relazioni proponi come coinvolgere due personaggi specifici del cast, citandoli per nome (45–65 parole). Nelle note private dai due spunti concreti da recitare (35–55 parole). Ogni opinione è in seconda persona, 20–32 parole: un'impressione riconoscibile e una domanda o un approccio distinto adatto al ruolo effettivo dell'altra persona nel cast. Usa un tratto sociale o un atteggiamento legato al tema e alla professione, senza suggerire che abbia visto, sentito o registrato eventi specifici. Atmosphere (45–65 parole): descrivi con dettagli sensoriali precisi l'atmosfera del tema scelto, negli spazi già dati. Tension (45–65 parole): descrivi il contrasto tra ciò che ci si aspettava dalla serata e come ci si sente ora, con un invito a interpretare i ruoli. Usa due paragrafi autonomi ed evita di ripetere l'introduzione o inventare nuovi fatti.`;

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
      const schema = object(offset === 0 ? { cards, atmosphere: text, tension: text } : { cards });
      const response = await fetch('/api/generate', {
        method: 'POST', signal: timeout.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase: 'narrative_enrichment',
          prompt: paragraphPrompt + '\n' + JSON.stringify({ theme, opening: offset === 0 ? story.commonDocument.introduction : undefined, cast, selected: selected.map(member => member.id) }),
          response_format: { type: 'json_schema', json_schema: { name: 'case_portraits', strict: true, schema } },
        }),
      });
      if (response.status === 502) continue;
      if (!response.ok) break;
      const data = await response.json();
      if (typeof data.content !== 'string') continue;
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
