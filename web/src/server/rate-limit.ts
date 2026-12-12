/** Limitador de taxa em memória (janela fixa). Basta enquanto o painel roda só na máquina do dono. */
interface Bucket {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as typeof globalThis & { __coachRateLimit?: Map<string, Bucket> };
const buckets = (globalStore.__coachRateLimit ??= new Map<string, Bucket>());

export interface RateLimit {
  max: number;
  windowMs: number;
}

/** Devolve `true` quando a chamada passou do limite. */
export function isRateLimited(request: Request, route: string, limit: RateLimit, now = Date.now()): boolean {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const key = `${route}:${ip}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + limit.windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > limit.max;
}

export function resetRateLimits() {
  buckets.clear();
}
