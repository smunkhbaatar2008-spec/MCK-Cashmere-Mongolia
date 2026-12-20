import { z } from "zod";

import { SIZE_ORDER } from "@/lib/catalog/types";

export const PRODUCT_STATUSES = ["ACTIVE", "DRAFT", "ARCHIVED"] as const;
export type ProductStatusId = (typeof PRODUCT_STATUSES)[number];

export const PRODUCT_STATUS: Record<
  ProductStatusId,
  { label: string; hint: string; dot: string }
> = {
  ACTIVE: {
    label: "Зарагдаж байгаа",
    hint: "Дэлгүүрт харагдана",
    dot: "bg-tone-ok",
  },
  DRAFT: {
    label: "Ноорог",
    hint: "Зөвхөн админд харагдана",
    dot: "bg-tone-warn",
  },
  ARCHIVED: { label: "Нуусан", hint: "Зарахаа больсон", dot: "bg-cloud/40" },
};

export const NEW_CATEGORY = "__new";
export const MAX_IMAGES = 8;

const optionalText = (max: number) =>
  z.string().trim().max(max, `${max} тэмдэгтээс хэтрэхгүй.`);

export const imageSchema = z.object({
  alt: z.string().trim().max(200),
  width: z.number().int().min(1).max(10_000),
  height: z.number().int().min(1).max(10_000),
  sm: z.string().max(500),
  md: z.string().max(500),
  lg: z.string().max(500),
});
export type ProductImageInput = z.infer<typeof imageSchema>;

const stock = z
  .number({ error: "Үлдэгдэл тоо байх ёстой." })
  .int("Үлдэгдэл бүхэл тоо байх ёстой.")
  .min(0)
  .max(99_999);

export const variantSchema = z.object({
  colorName: z.string().trim().min(1, "Өнгөний нэрээ бичнэ үү.").max(40),
  colorHex: z.string().regex(/^#[0-9a-f]{6}$/i, "Өнгөний код буруу."),
  size: z.enum(SIZE_ORDER as [string, ...string[]]),
  stock,
  /** Маягт нээхэд байсан үлдэгдэл. Хадгалахад зөвхөн ЗӨРҮҮГ нэмнэ — завсарт нь орсон захиалгыг дарахгүй. */
  base: stock,
});
export type VariantInput = z.infer<typeof variantSchema>;

export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Барааны нэрээ бичнэ үү.")
      .max(120, "Нэр хэт урт байна."),
    price: z
      .number({ error: "Үнээ тоогоор бичнэ үү." })
      .int("Үнэ бүхэл төгрөг байна.")
      .min(0, "Үнэ сөрөг байж болохгүй.")
      .max(100_000_000, "Үнэ хэт өндөр байна."),
    category: z.string().trim().min(1, "Ангиллаа сонгоно уу.").max(80),
    newCategory: optionalText(60),
    description: optionalText(4000),
    composition: optionalText(1000),
    care: optionalText(1000),
    status: z.enum(PRODUCT_STATUSES),
    isNew: z.boolean(),
    images: z
      .array(imageSchema)
      .max(MAX_IMAGES, `Зураг ${MAX_IMAGES}-аас хэтрэхгүй.`),
    variants: z.array(variantSchema).max(200),
  })
  .superRefine((p, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (p.category === NEW_CATEGORY && p.newCategory.length < 2)
      issue("category", "Шинэ ангиллын нэрээ бичнэ үү.");
    const keys = p.variants.map(
      (v) => `${v.colorName.toLocaleLowerCase("mn")}|${v.size}`,
    );
    if (new Set(keys).size !== keys.length)
      issue("variants", "Ижил нэртэй өнгө давхар орсон байна.");
    // Дэлгүүрт гарах бараа бүрэн байх ёстой; ноорог дутуу байж болно
    if (p.status !== "ACTIVE") return;
    if (p.price < 1) issue("price", "Зарагдах бараанд үнэ хэрэгтэй.");
    if (p.images.length === 0)
      issue("images", "Зарагдах бараанд дор хаяж нэг зураг хэрэгтэй.");
    if (p.variants.length === 0)
      issue("variants", "Дор хаяж нэг өнгө, хэмжээ нэмнэ үү.");
  });

export type ProductInput = z.infer<typeof productSchema>;
export type ProductFormField = keyof ProductInput;

const LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "ye",
  ё: "yo",
  ж: "j",
  з: "z",
  и: "i",
  й: "i",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  ө: "u",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ү: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sh",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/** "Өргөн цамц" → "urgun-tsamts" */
export function slugify(text: string): string {
  const s = [...text.toLocaleLowerCase("mn").normalize("NFC")]
    .map((ch) => LATIN[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return s || "baraa";
}
