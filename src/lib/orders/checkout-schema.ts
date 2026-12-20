import { z } from "zod";

import { CITIES } from "@/content/site";

/** Захиалгын маягтын шалгалт — сервер ба (сонголтоор) клиент хоёуланд. */
export const checkoutSchema = z.object({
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
  city: z.enum(CITIES, { error: "Хот, аймгаа сонгоно уу." }),
  district: z.string().trim().min(2, "Дүүрэг/сумаа оруулна уу.").max(80),
  address: z
    .string()
    .trim()
    .min(5, "Хаягаа дэлгэрэнгүй бичнэ үү.")
    .max(300, "Хаяг хэт урт байна."),
  note: z
    .string()
    .trim()
    .max(500, "Тайлбар 500 тэмдэгтээс ихгүй.")
    .transform((v) => (v === "" ? undefined : v)),
  payment: z.literal("BANK_TRANSFER", { error: "Төлбөрийн аргаа сонгоно уу." }),
  agree: z.literal("on", { error: "Нөхцөлийг зөвшөөрнө үү." }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutField = keyof CheckoutInput;
