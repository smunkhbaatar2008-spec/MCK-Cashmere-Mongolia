"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { type ProfileField, profileSchema } from "@/lib/account/schema";
import { clearAccount, writeProfile } from "@/lib/account/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  clearFailures,
  isRateLimited,
  recordFailure,
} from "@/lib/auth/rate-limit";
import { tooManyRequests } from "@/lib/cart/limit";
import {
  type AuthField,
  loginSchema,
  registerSchema,
} from "@/lib/customers/schema";
import {
  clearCustomerSession,
  isCustomerAuthConfigured,
  readCustomerId,
  setCustomerSession,
} from "@/lib/customers/session";
import {
  createCustomer,
  findCredentials,
  getCustomer,
  PhoneTakenError,
  storeMode,
  updateCustomer,
} from "@/lib/customers/store";

export type ProfileState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<ProfileField, string>>;
  values?: Record<string, string>;
  at?: number;
};

export type AuthState = {
  error?: string;
  fieldErrors?: Partial<Record<AuthField, string>>;
  values?: Record<string, string>;
};

const PROFILE_FIELDS = [
  "name",
  "phone",
  "email",
  "city",
  "district",
  "address",
] as const;

function collect(
  formData: FormData,
  fields: readonly string[],
  max = 400,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const f of fields) {
    const v = formData.get(f);
    values[f] = typeof v === "string" ? v.slice(0, max) : "";
  }
  return values;
}

function firstErrors<K extends string>(
  error: z.ZodError,
): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  for (const [k, v] of Object.entries(z.flattenError(error).fieldErrors) as [
    K,
    string[] | undefined,
  ][]) {
    if (v?.[0]) out[k] = v[0];
  }
  return out;
}

async function clientIp(): Promise<string> {
  return (
    (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  );
}

function unavailable(): string | null {
  if (!isCustomerAuthConfigured())
    return "Бүртгэл түр ажиллахгүй байна (AUTH_SECRET тохируулаагүй).";
  if (storeMode() === "none")
    return "Бүртгэл түр ажиллахгүй байна (өгөгдлийн сан холбогдоогүй).";
  return null;
}

/** Профайлын мэдээллийг хадгалах. Нэвтэрсэн бол бүртгэлд, үгүй бол энэ төхөөрөмжид. */
export async function saveProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const customerId = await readCustomerId();
  const customer = customerId ? await getCustomer(customerId) : null;
  const values = collect(formData, PROFILE_FIELDS);
  // Нэвтэрсэн хэрэглэгчийн утас = нэвтрэх нэр, маягтаас өөрчлөхгүй
  if (customer) values.phone = customer.phone;

  const parsed = profileSchema.safeParse(values);
  if (!parsed.success)
    return {
      fieldErrors: firstErrors<ProfileField>(parsed.error),
      values,
      at: Date.now(),
    };

  const p = parsed.data;
  if (customer) {
    await updateCustomer(customer.id, {
      name: p.name,
      email: p.email ?? null,
      city: p.city,
      district: p.district,
      address: p.address,
    });
  }
  await writeProfile(p);
  return { ok: true, at: Date.now() };
}

/** Энэ төхөөрөмжөөс мэдээлэл, захиалгын түүхийг устгах (мөн гарна). */
export async function deleteAccount(): Promise<void> {
  await clearAccount();
  await clearCustomerSession();
}

/** Шинээр бүртгүүлэх. */
export async function register(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const values = collect(
    formData,
    ["name", "phone", "email", "password", "confirm"],
    200,
  );
  const safeValues = {
    name: values.name,
    phone: values.phone,
    email: values.email,
  };
  const off = unavailable();
  if (off) return { error: off, values: safeValues };

  if (formData.get("company"))
    return { error: "Бүртгэл амжилтгүй.", values: safeValues };

  const parsed = registerSchema.safeParse(values);
  if (!parsed.success)
    return {
      fieldErrors: firstErrors<AuthField>(parsed.error),
      values: safeValues,
    };

  if (tooManyRequests(`register:${await clientIp()}`, 5, 60 * 60_000)) {
    return {
      error: "Хэт олон оролдлого. Түр хүлээгээд дахин оролдоно уу.",
      values: safeValues,
    };
  }

  const d = parsed.data;
  let id: string;
  try {
    id = await createCustomer({
      phone: d.phone,
      name: d.name,
      email: d.email ?? null,
      passwordHash: await hashPassword(d.password),
    });
  } catch (e) {
    if (e instanceof PhoneTakenError) {
      return {
        fieldErrors: { phone: "Энэ дугаараар бүртгэл байна. Нэвтэрнэ үү." },
        values: safeValues,
      };
    }
    console.error("register failed", e);
    return {
      error: "Бүртгэл хадгалахад алдаа гарлаа. Дахин оролдоно уу.",
      values: safeValues,
    };
  }
  await setCustomerSession(id);
  redirect("/account");
}

/** Нэвтрэх. Буруу оролдлогыг хязгаарлана, аль талбар буруу болохыг хэлэхгүй. */
export async function login(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const values = collect(formData, ["phone", "password"], 200);
  const safeValues = { phone: values.phone };
  const off = unavailable();
  if (off) return { error: off, values: safeValues };

  const parsed = loginSchema.safeParse(values);
  if (!parsed.success)
    return {
      fieldErrors: firstErrors<AuthField>(parsed.error),
      values: safeValues,
    };

  const key = `customer:${await clientIp()}:${parsed.data.phone}`;
  if (isRateLimited(key)) {
    return {
      error: "Хэт олон буруу оролдлого. 15 минутын дараа дахин оролдоно уу.",
      values: safeValues,
    };
  }

  const cred = await findCredentials(parsed.data.phone);
  // Бүртгэлгүй дугаар дээр ч hash шалгаж, хугацааны зөрүүгээр мэдээлэл алдагдуулахгүй
  const ok = await verifyPassword(
    parsed.data.password,
    cred?.passwordHash ??
      "scrypt:32768:8:1:AAAAAAAAAAAAAAAAAAAAAA:" + "A".repeat(86),
  );
  if (!cred || !ok) {
    recordFailure(key);
    return { error: "Утас эсвэл нууц үг буруу байна.", values: safeValues };
  }
  clearFailures(key);
  await setCustomerSession(cred.id);
  redirect("/account");
}

export async function logout(): Promise<void> {
  await clearCustomerSession();
  redirect("/account");
}
