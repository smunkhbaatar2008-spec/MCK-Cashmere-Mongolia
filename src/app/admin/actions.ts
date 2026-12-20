"use server";

import { redirect } from "next/navigation";

import { LOGIN_PATH } from "@/lib/auth/config";
import { clearSessionCookie } from "@/lib/auth/session";

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect(LOGIN_PATH);
}
