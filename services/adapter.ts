import type { GenerationOptions } from './generationTypes';
import type { StoryData } from '../types';
import { verifyProof, generateVerifiedMystery } from './verifiedMystery';
import { enrichNarrative } from './narrativeEnrichment';
import { createGenerationRuntime } from './generationRuntime';
import { auditVerifiedCase } from './caseQuality';
import { narrativeCooldown, postponeNarrative, readRecentCases, rememberCase } from './caseHistory';

export async function generateMurderMysteryStory(playerCount: number, theme: string, options?: GenerationOptions): Promise<StoryData> {
  const cleanTheme = theme.trim();
  const runtime = createGenerationRuntime(playerCount, cleanTheme, options);
  runtime.assertActive();
  const saved = runtime.checkpoint.finalStory;
  if (saved && (saved.casePlan ? auditVerifiedCase(saved, playerCount).valid : verifyProof(saved).valid)) return saved;

  const previous = runtime.getStage<{ seed: number; recentFingerprints?: string[] }>('verified_case');
  const seed = previous?.value.seed ?? options?.seed ?? globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  const recentFingerprints = previous?.value.recentFingerprints ?? options?.recentFingerprints ?? readRecentCases();
  let accepted: StoryData | undefined;
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidateSeed = (seed + attempt * 0x9e3779b9) >>> 0;
    const candidate = generateVerifiedMystery(playerCount, cleanTheme, candidateSeed, { recentFingerprints });
    const audit = auditVerifiedCase(candidate, playerCount);
    if (!audit.valid) {
      console.warn('Case audit failed', audit.issues.map(issue => issue.code));
      continue;
    }
    accepted = candidate;
    runtime.saveStage('verified_case', { seed: candidateSeed, recentFingerprints }, true);
    break;
  }
  if (!accepted) throw new Error('Non è stato possibile verificare un caso completo. Riprova.');

  runtime.progress('character_batch', 'Il caso è pronto. L’AI sta personalizzando apertura e personaggi.');
  const enriched = await enrichNarrative(accepted, cleanTheme, options?.signal, undefined, {
    cooldownUntil: narrativeCooldown(),
    onAttempt(metric) {
      if (metric.retryAfterSeconds) postponeNarrative(metric.retryAfterSeconds);
      const { phase, stage, attempts, contentStatus, retryAfterSeconds, ...request } = metric;
      const providerAttempts = attempts?.length ? attempts : [request];
      for (const [index, attempt] of providerAttempts.entries()) {
        runtime.recordMetric({
          ...attempt, phase, scope: stage,
          status: typeof attempt.status === 'number' ? attempt.status : 0,
          outcome: typeof attempt.status !== 'number' ? attempt.status
            : index === providerAttempts.length - 1 ? contentStatus : undefined,
          retryAfterSeconds,
        });
      }
    },
  });
  runtime.assertActive();
  const result = auditVerifiedCase(enriched, playerCount).valid ? enriched : accepted;
  rememberCase(result.casePlan!.fingerprint);
  return runtime.complete(result);
}
