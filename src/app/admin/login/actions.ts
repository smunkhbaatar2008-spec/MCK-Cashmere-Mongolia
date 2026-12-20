"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { verifyPassword } from "@/lib/auth/password";
import { clearFailures, isRateLimited, recordFailure } from "@/lib/auth/rate-limit";
import { safeAdminPath } from "@/lib/auth/redirect";
import { setSessionCookie } from "@/lib/auth/session";
import { getAuthEnv, isAuthConfigured } from "@/lib/env";

export type LoginState = {
  error?: string;
  fieldErrors?: { email?: string; password?: string };
  /** Алдаа гарсан үед имэйлийг дахин бөглөхгүйн тулд буцаана (нууц үгийг хэзээ ч буцаахгүй). */
  email?: string;
};

const loginSchema = z.object({
  email: z.email("Имэйл хаяг буруу байна.").max(254),
  password: z.string().min(1, "Нууц үгээ оруулна уу.").max(256),
  next: z.string().max(512).optional(),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = formData.get("email");
  const parsed = loginSchema.safeParse({
    email: typeof rawEmail === "string" ? rawEmail.trim() : rawEmail,
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  const echoEmail = typeof rawEmail === "string" ? rawEmail.slice(0, 254) : "";

  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return {
      fieldErrors: { email: fields.email?.[0], password: fields.password?.[0] },
      email: echoEmail,
    };
  }

  if (!isAuthConfigured()) {
    return {
      error: "Админы нэвтрэлт тохируулагдаагүй байна. .env.local файлыг шалгана уу.",
      email: echoEmail,
    };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) {
    return {
      error: "Хэт олон удаа буруу оролдлоо. 15 минутын дараа дахин оролдоно уу.",
      email: echoEmail,
    };
  }

  const env = getAuthEnv();
  const email = parsed.data.email.toLowerCase();
  // Нууц үгийг имэйл буруу байсан ч заавал шалгана — хариу өгөх хугацаагаар
  // аль нь буруу болохыг таах боломжгүй болгоно.
  const passwordOk = await verifyPassword(parsed.data.password, env.ADMIN_PASSWORD_HASH);
  const emailOk = email === env.ADMIN_EMAIL.toLowerCase();

  if (!passwordOk || !emailOk) {
    recordFailure(ip);
    return { error: "Имэйл эсвэл нууц үг буруу байна.", email: echoEmail };
  }

  clearFailures(ip);
  await setSessionCookie(email);
  redirect(safeAdminPath(parsed.data.next));
}
