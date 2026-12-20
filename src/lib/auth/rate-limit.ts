import "server-only";

/**
 * Нууц үг таах оролдлогыг хязгаарлана: нэг IP-ээс 15 минутад 5 удаа буруу.
 *
 * АНХААР: санах ойд хадгалдаг тул Vercel-ийн serverless-д instance бүр тусдаа
 * тоолно (хамгаалалт сул). 5-р үе шатанд Upstash Redis гэх мэт нийтлэг хадгалалт руу
 * шилжүүлэх нь зүйтэй. Одоогийн хамгаалалтын гол давхарга: удаан scrypt + урт нууц үг.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const failures = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string, now = Date.now()): boolean {
  const entry = failures.get(key);
  if (!entry) return false;
  if (entry.resetAt <= now) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(key: string, now = Date.now()): void {
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) {
    failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
  // Санах ой дүүрэхээс сэргийлж хуучирсныг цэвэрлэнэ.
  if (failures.size > 10_000) {
    for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
  }
}

export function clearFailures(key: string): void {
  failures.delete(key);
}
