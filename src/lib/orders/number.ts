import "server-only";

import { randomBytes } from "node:crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // андуурагдах 0/O, 1/I-гүй

function randomCode(len: number): string {
  const bytes = randomBytes(len);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** "MCK-261217-4K7Q" — хүнд уншигдах захиалгын дугаар. */
export function orderNumber(now: Date, prefix = "MCK"): string {
  const ub = new Date(now.getTime() + 8 * 3600_000); // Улаанбаатарын цаг (UTC+8)
  const ymd = ub.toISOString().slice(2, 10).replaceAll("-", "");
  return `${prefix}-${ymd}-${randomCode(4)}`;
}

/** Захиалгын төлөвийн хуудасны нууц түлхүүр (таах боломжгүй). */
export function publicToken(): string {
  return randomBytes(18).toString("base64url");
}
