import "server-only";

import { z } from "zod";

/**
 * Серверийн нууц тохиргоог Zod-оор шалгана. Дутуу/буруу бол ойлгомжтой алдаа заана.
 * Build үед биш, анх хэрэглэгдэх үед (lazy) шалгана — түлхүүргүйгээр build хийх боломжтой.
 */
const authEnvSchema = z.object({
  AUTH_SECRET: z
    .string({ error: "AUTH_SECRET тохируулаагүй байна (.env.example-ийг үз)." })
    .min(32, "AUTH_SECRET дор хаяж 32 тэмдэгт байх ёстой."),
  ADMIN_EMAIL: z.email({ error: "ADMIN_EMAIL зөв имэйл биш эсвэл тохируулаагүй байна." }),
  ADMIN_PASSWORD_HASH: z
    .string({ error: "ADMIN_PASSWORD_HASH тохируулаагүй байна (npm run admin:hash)." })
    .startsWith("scrypt:", "ADMIN_PASSWORD_HASH-ийг `npm run admin:hash`-аар үүсгэнэ үү."),
});

export type AuthEnv = z.infer<typeof authEnvSchema>;

let cached: AuthEnv | null = null;

export function getAuthEnv(): AuthEnv {
  if (cached) return cached;
  const parsed = authEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const messages = parsed.error.issues.map((i) => `- ${i.message}`).join("\n");
    throw new Error(`Админы нэвтрэлтийн тохиргоо дутуу байна:\n${messages}`);
  }
  cached = parsed.data;
  return cached;
}

/** Нэвтрэлт тохируулагдсан эсэх (нэвтрэх хуудсанд ойлгомжтой мэдэгдэл харуулахад). */
export function isAuthConfigured(): boolean {
  return authEnvSchema.safeParse(process.env).success;
}
