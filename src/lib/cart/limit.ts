import "server-only";

/**
 * Энгийн хурд хязгаарлагч (санах ойд). Захиалга спамдахаас сэргийлнэ.
 * АНХААР: serverless-д instance бүр тусдаа тоолно — 5-р үе шатанд Redis рүү шилжүүлнэ.
 */
const hits = new Map<string, number[]>();

export function tooManyRequests(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) {
    for (const [k, v] of hits)
      if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return false;
}
