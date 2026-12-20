import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { io } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

/*
 * Хэрэглэгчийн session: гарын үсэгтэй (HMAC-SHA256) httpOnly cookie.
 * Админы session-оос ТУСДАА cookie, тусдаа "purpose" — нэгийг нь нөгөөд ашиглах боломжгүй.
 */
const COOKIE = "mck_customer";
const TTL = 60 * 60 * 24 * 30; // 30 хоног

function secret(): string | null {
  const s = process.env.AUTH_SECRET;
  return s && s.length >= 32 ? s : null;
}

export function isCustomerAuthConfigured(): boolean {
  return secret() !== null;
}

const sign = (body: string, key: string) =>
  createHmac("sha256", key).update(`customer:${body}`).digest("base64url");
const payloadSchema = z.object({
  sub: z.string().min(1).max(64),
  exp: z.number().int(),
});

export async function readCustomerId(): Promise<string | null> {
  const key = secret();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!key || !token) return null;
  // Хугацаа шалгахад одоогийн цаг хэрэгтэй — хүсэлт бүрт шинээр уншина гэж Next-д мэдэгдэнэ
  await io();
  const [body, sig, ...rest] = token.split(".");
  if (!body || !sig || rest.length) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(body, key));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = payloadSchema.parse(
      JSON.parse(Buffer.from(body, "base64url").toString("utf8")),
    );
    return p.exp * 1000 > Date.now() ? p.sub : null;
  } catch {
    return null;
  }
}

/** Зөвхөн Server Action-аас. */
export async function setCustomerSession(id: string): Promise<void> {
  const key = secret();
  if (!key) throw new Error("AUTH_SECRET тохируулаагүй байна.");
  const body = Buffer.from(
    JSON.stringify({ sub: id, exp: Math.floor(Date.now() / 1000) + TTL }),
  ).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body, key)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL,
  });
}

export async function clearCustomerSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
