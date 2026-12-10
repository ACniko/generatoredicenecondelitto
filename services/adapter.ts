import type { GenerationOptions } from './generationTypes';
import type { StoryData } from '../types';
import { verifyProof, generateVerifiedMystery } from './verifiedMystery';
import { enrichNarrative } from './narrativeEnrichment';
import { createGenerationRuntime } from './generationRuntime';

export async function generateMurderMysteryStory(playerCount: number, theme: string, options?: GenerationOptions): Promise<StoryData> {
  const cleanTheme = theme.trim();
  const runtime = createGenerationRuntime(playerCount, cleanTheme, options);
  runtime.assertActive();
  const saved = runtime.checkpoint.finalStory;
  if (saved && verifyProof(saved).valid) return saved;
  const previous = runtime.getStage<{ seed: number }>('verified_case');
  const seed = previous?.value.seed ?? globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  const story = generateVerifiedMystery(playerCount, cleanTheme, seed);
  runtime.saveStage('verified_case', { seed }, true);
  runtime.progress('character_batch', 'L’AI sta scrivendo i ritratti e le opinioni dei personaggi.');
  const enriched = await enrichNarrative(story, cleanTheme, options?.signal);
  runtime.assertActive();
  return runtime.complete(verifyProof(enriched).valid ? enriched : story);
}
