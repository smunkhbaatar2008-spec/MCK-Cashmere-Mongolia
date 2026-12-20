import { z } from "zod";

import { CITIES } from "@/content/site";

/** Профайлын мэдээлэл (энэ төхөөрөмж дээр хадгалагдана). */
export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Нэрээ оруулна уу.")
    .max(80, "Нэр хэт урт байна."),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+?976/, ""))
    .pipe(
      z.string().regex(/^[5-9]\d{7}$/, "Утасны дугаар 8 оронтой байх ёстой."),
    ),
  email: z
    .string()
    .trim()
    .max(254)
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.email("Имэйл хаяг буруу байна.").optional()),
  city: z.enum(CITIES).catch("Улаанбаатар"),
  district: z.string().trim().max(80, "Хэт урт байна.").catch(""),
  address: z.string().trim().max(300, "Хаяг хэт урт байна."),
});

export type Profile = z.infer<typeof profileSchema>;
export type ProfileField = keyof Profile;

/** Энэ төхөөрөмжөөс өгсөн захиалгын лавлагаа (хамгийн сүүлийн 20). */
export const orderRefSchema = z.object({
  /** захиалгын дугаар */
  n: z.string().max(40),
  /** өгөгдлийн сан дахь publicToken (ЖИШЭЭ горимд байхгүй) */
  t: z.string().max(64).optional(),
  total: z.number().int().min(0),
  count: z.number().int().min(0),
  /** ISO огноо */
  at: z.string().max(40),
  sample: z.boolean(),
});
export type OrderRef = z.infer<typeof orderRefSchema>;
export const MAX_ORDER_REFS = 20;
