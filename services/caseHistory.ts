const key = 'murder-mystery:case-history:v1';
const cooldownKey = 'murder-mystery:narrative-cooldown:v1';
const limit = 5;

export function readRecentCases(storage?: Pick<Storage, 'getItem'>): string[] {
  try {
    const stored: unknown = JSON.parse((storage ?? localStorage).getItem(key) ?? '[]');
    return Array.isArray(stored)
      ? [...new Set(stored.filter((value): value is string => typeof value === 'string' && value.length > 0 && value.length < 200))].slice(0, limit)
      : [];
  } catch {
    return [];
  }
}

export function rememberCase(fingerprint: string, storage?: Pick<Storage, 'getItem' | 'setItem'>): void {
  try {
    const target = storage ?? localStorage;
    const previous = readRecentCases(target);
    target.setItem(key, JSON.stringify([fingerprint, ...previous.filter(value => value !== fingerprint)].slice(0, limit)));
  } catch {
    // History is best effort when storage is disabled. Generation and saving the current case can still complete.
  }
}

export function narrativeCooldown(): number | undefined {
  try {
    const time = Number(localStorage.getItem(cooldownKey));
    if (Number.isFinite(time) && time > Date.now()) return time;
  } catch {
    // The provider still applies its own limits when local storage is unavailable.
  }
}

export function postponeNarrative(seconds: number): void {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  try {
    const time = Date.now() + Math.ceil(seconds) * 1000;
    localStorage.setItem(cooldownKey, String(Math.max(time, narrativeCooldown() ?? 0)));
  } catch {
    // Generation already falls back to the verified editorial case.
  }
}
