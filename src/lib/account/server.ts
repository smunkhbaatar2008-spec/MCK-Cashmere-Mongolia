import "server-only";

import { cookies } from "next/headers";
import { z } from "zod";

import {
  MAX_ORDER_REFS,
  type OrderRef,
  orderRefSchema,
  type Profile,
  profileSchema,
} from "./schema";

/*
 * Төхөөрөмжид суурилсан профайл: httpOnly cookie (JavaScript уншихгүй, зөвхөн сервер).
 * Бодит нэвтрэлт (утасны OTP) нэмэгдэхэд эдгээр функцийн дотоод хэсгийг л солино.
 */
const PROFILE_COOKIE = "mck_profile";
const ORDERS_COOKIE = "mck_orders";

const OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

function parse<T>(raw: string | undefined, schema: z.ZodType<T>): T | null {
  if (!raw) return null;
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export async function readProfile(): Promise<Profile | null> {
  return parse((await cookies()).get(PROFILE_COOKIE)?.value, profileSchema);
}

/** Зөвхөн Server Action-аас. */
export async function writeProfile(p: Profile): Promise<void> {
  (await cookies()).set(PROFILE_COOKIE, JSON.stringify(p), OPTIONS);
}

export async function readOrderRefs(): Promise<OrderRef[]> {
  return (
    parse(
      (await cookies()).get(ORDERS_COOKIE)?.value,
      z.array(orderRefSchema).max(MAX_ORDER_REFS),
    ) ?? []
  );
}

/** Зөвхөн Server Action-аас. Шинэ захиалгыг жагсаалтын эхэнд нэмнэ. */
export async function addOrderRef(ref: OrderRef): Promise<void> {
  const refs = [
    ref,
    ...(await readOrderRefs()).filter((r) => r.n !== ref.n),
  ].slice(0, MAX_ORDER_REFS);
  (await cookies()).set(ORDERS_COOKIE, JSON.stringify(refs), OPTIONS);
}

/** Зөвхөн Server Action-аас. Профайл, захиалгын түүхийг энэ төхөөрөмжөөс устгана. */
export async function clearAccount(): Promise<void> {
  const store = await cookies();
  store.delete(PROFILE_COOKIE);
  store.delete(ORDERS_COOKIE);
}
