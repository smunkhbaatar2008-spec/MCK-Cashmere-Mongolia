/**
 * Нууц үгийн hash — Node-ийн суурь `scrypt` (нэмэлт сан шаардлагагүй).
 *
 * Формат: `scrypt:N:r:p:<salt>:<hash>` (base64url). `$` тэмдэг ашиглаагүй нь
 * санаатай — Next.js `.env` файл дахь `$`-ийг хувьсагч гэж задалдаг.
 *
 * Энэ файл `server-only` импортлохгүй: `scripts/hash-password.ts` мөн ашигладаг.
 * Зөвхөн сервер талын модулиудаас (session, actions) импортлоно.
 */
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const N = 2 ** 15;
const r = 8;
const p = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function derive(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, { ...options, maxmem: 128 * N * r * 2 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await derive(password, salt, { N, r, p });
  return ["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join(":");
}

/** Хугацааны зөрүүгээр мэдээлэл алдагдуулахгүйн тулд `timingSafeEqual`-аар харьцуулна. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, nStr, rStr, pStr, saltB64, keyB64] = parts;
  const cost = Number(nStr);
  const blockSize = Number(rStr);
  const parallel = Number(pStr);
  if (![cost, blockSize, parallel].every(Number.isSafeInteger)) return false;

  const expected = Buffer.from(keyB64, "base64url");
  if (expected.length !== KEY_LENGTH) return false;

  try {
    const actual = await derive(password, Buffer.from(saltB64, "base64url"), {
      N: cost,
      r: blockSize,
      p: parallel,
    });
    return timingSafeEqual(actual, expected);
  } catch {
    // Буруу параметртэй (эвдэрсэн) hash — нэвтрүүлэхгүй.
    return false;
  }
}
