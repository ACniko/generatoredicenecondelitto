import type { GenerationOptions } from './generationTypes';
import type { StoryData } from '../types';
import { verifyProof, generateVerifiedMystery } from './verifiedMystery';
import { createGenerationRuntime } from './generationRuntime';

export async function generateMurderMysteryStory(playerCount: number, theme: string, options?: GenerationOptions): Promise<StoryData> {
  const cleanTheme = theme.trim();
  const runtime = createGenerationRuntime(playerCount, cleanTheme, options);
  runtime.assertActive();
  const saved = runtime.checkpoint.finalStory;
  if (saved && verifyProof(saved).valid) return saved;
  const seed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  const story = generateVerifiedMystery(playerCount, cleanTheme, seed);
  runtime.saveStage('verified_case', { seed }, true);
  return runtime.complete(story);
}
