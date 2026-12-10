import Groq from 'groq-sdk';

export const config = { maxDuration: 300 };

const phasePolicies = {
  canonical_plan: [8192], canonical_clues: [2048, 4], common_document: [2304], solution: [1792],
  evidence_batch: [1536, 4], character_batch: [3072, 2], field_repair: [2304, 4],
  story_verification: [8192], themes: [4096], narrative_enrichment: [4096],
};
const fastPhases = new Set(['themes', 'narrative_enrichment', 'canonical_clues', 'common_document', 'evidence_batch', 'character_batch']);
const narrativeBudgets = { opening: 1080, cards: [405, 600, 790], repair: 200 };
const usageFields = ['promptTokens', 'completionTokens', 'totalTokens', 'cachedTokens', 'reasoningTokens'];

function requestMetadata(result, phase, status, startedAt) {
  const usage = result?.usage;
  const metadata = { phase, status, elapsedMs: Math.max(0, performance.now() - startedAt) };
  const values = {
    promptTokens: usage?.prompt_tokens, completionTokens: usage?.completion_tokens,
    totalTokens: usage?.total_tokens, cachedTokens: usage?.prompt_tokens_details?.cached_tokens,
    reasoningTokens: usage?.completion_tokens_details?.reasoning_tokens,
  };
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) metadata[key] = value;
  }
  const requestId = result?.x_groq?.id ?? result?._request_id ?? result?.request_id;
  if (typeof requestId === 'string') metadata.requestId = requestId;
  const finishReason = result?.choices?.[0]?.finish_reason;
  if (typeof finishReason === 'string') metadata.finishReason = finishReason;
  return metadata;
}

function isTokenRateLimitError(error) {
  if (error?.status === 429 || error?.code === 'rate_limit_exceeded') return true;
  const message = String(error?.message ?? '');
  return /rate_limit_exceeded|tokens per minute\s*\(TPM\)/i.test(message);
}

function isStructuredOutputFailure(error) {
  const message = String(error?.message ?? '');
  return /json_validate_failed|failed to generate JSON/i.test(message);
}

function narrativeShape(schema, depth = 0) {
  if (schema?.type === 'string') return '';
  if (depth >= 4 || schema?.type !== 'object' || !schema.properties) return undefined;
  const fields = Object.entries(schema.properties).slice(0, 6);
  return Object.fromEntries(fields.map(([field, value]) => [field.slice(0, 32), narrativeShape(value, depth + 1)]));
}

function getRetryAfterSeconds(error) {
  const message = String(error?.message ?? '');
  const waitMatch = message.match(/try again in\s+(?:(\d+(?:\.\d+)?)\s*m)?\s*(\d+(?:\.\d+)?)\s*s/i);
  if (waitMatch) return Math.min(86400, Math.max(1, Math.ceil(Number(waitMatch[1] ?? 0) * 60 + Number(waitMatch[2]))));

  const headers = error?.headers;
  const retryAfter = headers?.get?.('retry-after') ?? headers?.['retry-after'];
  if (retryAfter) {
    const seconds = Number.parseFloat(String(retryAfter));
    if (Number.isFinite(seconds)) return Math.min(86400, Math.max(1, Math.ceil(seconds)));
    const dateSeconds = Math.ceil((Date.parse(String(retryAfter)) - Date.now()) / 1000);
    if (Number.isFinite(dateSeconds)) return Math.min(86400, Math.max(1, dateSeconds));
  }
  const retryAfterMs = headers?.get?.('retry-after-ms') ?? headers?.['retry-after-ms'];
  if (retryAfterMs && Number.isFinite(Number(retryAfterMs))) {
    return Math.min(86400, Math.max(1, Math.ceil(Number(retryAfterMs) / 1000)));
  }
  return 15;
}

export default async function handler(req, res, dependencies = {}) {
  const startedAt = performance.now();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metodo non consentito.' });
  }
  if (!process.env.GROQ_API_KEY) return res.status(503).json({ error: 'Servizio AI non configurato.' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: 'Richiesta JSON non valida.' }); }
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt || prompt.length > 500000) return res.status(400).json({ error: 'Prompt mancante o troppo lungo.' });
  const allowedModels = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b'];
  const explicitPhase = body.phase !== undefined;
  if (explicitPhase && (typeof body.phase !== 'string' || !Object.hasOwn(phasePolicies, body.phase))) {
    return res.status(400).json({ error: 'Fase di generazione non valida.' });
  }
  const phase = explicitPhase ? body.phase : 'legacy';
  const requiredModel = fastPhases.has(phase) ? allowedModels[0] : allowedModels[1];
  if (explicitPhase && body.model !== undefined && body.model !== requiredModel &&
      !(fastPhases.has(phase) && phase !== 'themes' && body.model === allowedModels[1])) {
    return res.status(400).json({ error: 'Modello non valido per questa fase.' });
  }
  const model = explicitPhase ? requiredModel : allowedModels.includes(body.model) ? body.model : requiredModel;
  const policy = phasePolicies[phase];
  const reasoningEffort = phase === 'legacy' && model === allowedModels[1] ? 'medium' : 'low';
  const narrativeScope = body.narrativeScope;
  const scopedNarrative = phase === 'narrative_enrichment' && narrativeScope !== undefined;
  if (narrativeScope !== undefined && (!scopedNarrative || typeof narrativeScope !== 'string' || !Object.hasOwn(narrativeBudgets, narrativeScope) ||
      !Number.isInteger(body.batchSize) || body.batchSize < 1 || body.batchSize > (narrativeScope === 'repair' ? 1 : 3) ||
      !Number.isInteger(body.maxCompletionTokens) || body.maxCompletionTokens < 64 ||
      !Number.isInteger(body.timeoutMs) || body.timeoutMs < 1 || prompt.length > 7000)) {
    return res.status(400).json({ error: 'Limiti della scrittura narrativa non validi.' });
  }
  const phaseTokenBudget = model === allowedModels[1] && process.env.AI_PHASE_BUDGETS === 'legacy'
    ? 65536 : policy?.[0] ?? (model === allowedModels[0] ? 4096 : 65536);
  const narrativeTokenBudget = narrativeScope === 'cards' ? narrativeBudgets.cards[body.batchSize - 1] : narrativeBudgets[narrativeScope];
  const maxCompletionTokens = scopedNarrative ? Math.min(body.maxCompletionTokens, narrativeTokenBudget) : phaseTokenBudget;
  const timeoutMs = scopedNarrative ? Math.min(body.timeoutMs, 6000) : 240_000;
  const shape = scopedNarrative ? narrativeShape(body.response_format?.json_schema?.schema) : undefined;
  const message = shape
    ? prompt + '\nForma JSON esatta: ' + JSON.stringify(shape) + '\nSostituisci ogni stringa vuota con il testo richiesto.'
    : prompt;
  if (policy?.[1] && body.batchSize !== undefined && (!Number.isInteger(body.batchSize) || body.batchSize < 1 || body.batchSize > policy[1])) {
    return res.status(400).json({ error: 'Dimensione del gruppo non valida per questa fase.' });
  }
  let result;
  let responseModel = model;
  let responseTokenBudget = maxCompletionTokens;
  const attempts = [];
  const respond = (status, payload) => {
    const metadata = { ...requestMetadata(result, phase, status, startedAt), model: responseModel, maxCompletionTokens: responseTokenBudget, reasoningEffort, attempts, ...(scopedNarrative && { scope: narrativeScope }) };
    for (const name of usageFields) {
      const known = attempts.flatMap(attempt => typeof attempt[name] === 'number' ? [attempt[name]] : []);
      if (known.length) metadata[name] = known.reduce((sum, value) => sum + value, 0);
    }
    console.info('AI request', metadata);
    return res.status(status).json({ ...payload, metadata });
  };
  try {
    const GroqClient = dependencies.GroqClient ?? Groq;
    const client = new GroqClient({ apiKey: process.env.GROQ_API_KEY, timeout: timeoutMs, maxRetries: 0 });
    const request = {
      model,
      messages: [{ role: 'system', content: 'Rispondi esclusivamente con un oggetto JSON valido che soddisfi lo schema richiesto. Includi tutti i campi previsti e non aggiungere proprietà.' }, { role: 'user', content: message }],
      // The client validates each field separately, including partial responses.
      response_format: !scopedNarrative && body.response_format?.type === 'json_schema' ? body.response_format : { type: 'json_object' },
      temperature: typeof body.temperature === 'number' ? Math.min(2, Math.max(0, body.temperature)) : 0.7,
      reasoning_effort: reasoningEffort,
      max_completion_tokens: maxCompletionTokens,
    };
    const complete = async (providerRequest) => {
      const attemptStart = performance.now();
      const details = { model: providerRequest.model, maxCompletionTokens: providerRequest.max_completion_tokens };
      try {
        const completion = await client.chat.completions.create(providerRequest);
        const text = completion?.choices?.[0]?.message?.content?.trim();
        const finishReason = completion?.choices?.[0]?.finish_reason;
        let validJson = false;
        if (text && finishReason !== 'length') {
          try { JSON.parse(text); validJson = true; } catch { /* Invalid output still has usage. */ }
        }
        attempts.push({ ...requestMetadata(completion, phase, validJson ? 200 : 502, attemptStart), ...details });
        return { completion, text, validJson };
      } catch (error) {
        attempts.push({
          ...requestMetadata(error?.response?.data ?? error?.error ?? error, phase, isTokenRateLimitError(error) ? 429 : error?.status ?? 502, attemptStart),
          ...details,
        });
        throw error;
      }
    };
    let response;
    try {
      response = await complete(request);
    } catch (primaryError) {
      if (scopedNarrative) throw primaryError;
      const isNarrative = phase === 'narrative_enrichment';
      const previewFallback = explicitPhase && process.env.VERCEL_ENV === 'preview';
      const rateLimited = isTokenRateLimitError(primaryError);
      const providerStatus = primaryError?.status;
      const narrativeRetry = isNarrative && (isStructuredOutputFailure(primaryError) || providerStatus >= 500);
      if (!narrativeRetry && !((isNarrative || previewFallback) && rateLimited)) throw primaryError;
      const fallbackModel = isNarrative ? allowedModels[1] : 'qwen/qwen3.8-27b';
      const fallbackBudget = Math.min(maxCompletionTokens, 16384);
      console.info('AI fallback', { phase, previousModel: model, model: fallbackModel, status: rateLimited ? 429 : providerStatus ?? 502 });
      try {
        response = await complete({ ...request, model: fallbackModel, max_completion_tokens: fallbackBudget });
        responseModel = fallbackModel;
        responseTokenBudget = fallbackBudget;
      } catch (fallbackError) {
        if (isTokenRateLimitError(fallbackError) && getRetryAfterSeconds(fallbackError) < getRetryAfterSeconds(primaryError)) {
          responseModel = fallbackModel;
          responseTokenBudget = fallbackBudget;
          throw fallbackError;
        }
        // Keep the original cooldown if the alternative is unavailable or also rate limited.
        throw primaryError;
      }
    }
    result = response.completion;
    if (!response.validJson) return respond(502, { error: 'Risposta AI incompleta. Riprova.', ...(scopedNarrative ? { retryable: true } : {}) });
    return respond(200, { content: response.text });
  } catch (error) {
    result ??= error?.response?.data ?? error?.error ?? error;
    const rateLimited = isTokenRateLimitError(error);
    const status = rateLimited ? 429 : 502;
    const retryable = !rateLimited && isStructuredOutputFailure(error);
    const retryAfterSeconds = status === 429 ? getRetryAfterSeconds(error) : undefined;
    if (retryAfterSeconds) res.setHeader('Retry-After', String(retryAfterSeconds));
    const waitText = retryAfterSeconds >= 60
      ? `${Math.floor(retryAfterSeconds / 60)} minuti e ${retryAfterSeconds % 60} secondi`
      : `${retryAfterSeconds} secondi`;
    const message = status === 429
      ? `Limite temporaneo del servizio AI. Attendi circa ${waitText} e riprova.`
      : retryable ? 'Il modello non ha completato una risposta strutturata valida.'
      : error.status === 413 ? 'La richiesta AI è troppo lunga. Riprova con meno partecipanti o un tema più semplice.'
      : 'Il servizio AI non ha completato la richiesta. Riprova.';
    return respond(status, { error: message, ...(retryable ? { retryable: true } : {}) });
  }
}
