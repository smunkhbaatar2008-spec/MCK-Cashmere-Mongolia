import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { io } from "next/cache";
import { cookies } from "next/headers";

import { getAuthEnv } from "@/lib/env";

import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "./config";

/**
 * Гарын үсэгтэй (HMAC-SHA256) session cookie.
 * Агуулга: имэйл, хугацаа, нууц үгийн "хувилбар". Нууц үг солигдвол бүх хуучин
 * session автоматаар хүчингүй болно.
 *
 * Cookie нь httpOnly (JavaScript уншихгүй), secure (production), sameSite=lax.
 */

export type AdminSession = {
  email: string;
  /** Unix секунд */
  expiresAt: number;
};

type Payload = { sub: string; exp: number; pv: string };

function passwordVersion(hash: string): string {
  return createHash("sha256").update(hash).digest("base64url").slice(0, 16);
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createSessionToken(email: string, now = Date.now()): string {
  const { AUTH_SECRET, ADMIN_PASSWORD_HASH } = getAuthEnv();
  const payload: Payload = {
    sub: email,
    exp: Math.floor(now / 1000) + SESSION_TTL_SECONDS,
    pv: passwordVersion(ADMIN_PASSWORD_HASH),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body, AUTH_SECRET)}`;
}

export function verifySessionToken(token: string, now = Date.now()): AdminSession | null {
  const { AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_HASH } = getAuthEnv();

  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(body, AUTH_SECRET));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  let payload: Payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
  } catch {
    return null;
  }

  if (typeof payload.exp !== "number" || payload.exp * 1000 <= now) return null;
  if (payload.sub !== ADMIN_EMAIL.toLowerCase()) return null;
  if (payload.pv !== passwordVersion(ADMIN_PASSWORD_HASH)) return null;

  return { email: payload.sub, expiresAt: payload.exp };
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

export async function setSessionCookie(email: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(email), {
    ...cookieOptions,
    maxAge: SESSION_TTL_SECONDS,
  });
}

/**
 * АНХААР: `cookies().delete()` ашиглахгүй. `__Host-` cookie-г устгах Set-Cookie нь
 * Secure + Path=/ шинжтэй байх ёстой — эс бөгөөс хөтөч устгахаас татгалзаж,
 * "Гарах" дарсан ч session үлдэнэ. Иймд ижил шинжтэйгээр хоосон, 0 хугацаатай тавина.
 */
export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

export async function readSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Хугацаа шалгахад одоогийн цаг хэрэгтэй — io() нь үүнийг хүсэлт бүрт шинээр уншина гэж Next-д мэдэгдэнэ.
  await io();
  return verifySessionToken(token);
}
