interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const cutoff = now - windowMs;
  if (buckets.size > 500) {
    for (const [k, b] of buckets.entries()) {
      const fresh = b.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else b.timestamps = fresh;
    }
  }
  const current = buckets.get(key) ?? { timestamps: [] };
  current.timestamps = current.timestamps.filter((t) => t > cutoff);

  if (current.timestamps.length >= limit) {
    const oldest = current.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, current);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  current.timestamps.push(now);
  buckets.set(key, current);
  return {
    allowed: true,
    remaining: Math.max(0, limit - current.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local";
}

export function clearRateLimitBuckets() {
  buckets.clear();
}
