import { z } from "zod";

const phone = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+?976/, ""))
  .pipe(
    z.string().regex(/^[5-9]\d{7}$/, "Утасны дугаар 8 оронтой байх ёстой."),
  );

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Нэрээ оруулна уу.")
      .max(80, "Нэр хэт урт байна."),
    phone,
    email: z
      .string()
      .trim()
      .max(254)
      .transform((v) => (v === "" ? undefined : v))
      .pipe(z.email("Имэйл хаяг буруу байна.").optional()),
    password: z
      .string()
      .min(8, "Нууц үг дор хаяж 8 тэмдэгт.")
      .max(128, "Нууц үг хэт урт байна."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Нууц үг таарахгүй байна.",
  });

export const loginSchema = z.object({
  phone,
  password: z.string().min(1, "Нууц үгээ оруулна уу.").max(128),
});

export type AuthField = "name" | "phone" | "email" | "password" | "confirm";
