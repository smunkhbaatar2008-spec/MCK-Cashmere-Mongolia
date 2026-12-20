"use server";

import { randomBytes } from "node:crypto";

import { updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/dal";
import { CATALOG_TAG } from "@/lib/catalog/source";
import { productMode, ProductError, saveProduct } from "@/lib/products/repo";
import {
  type ProductFormField,
  type ProductImageInput,
  productSchema,
} from "@/lib/products/schema";
import { isOwnImage, putImage, storageReady } from "@/lib/storage";

export type SaveResult =
  | { ok: true; id: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<ProductFormField, string>>;
    };

const idSchema = z.string().min(1).max(80).nullable();

/** Бараа үүсгэх (id = null) / засах. Клиентийн шалгалтад итгэхгүй — бүгдийг энд дахин шалгана. */
export async function saveProductAction(
  rawId: unknown,
  rawInput: unknown,
): Promise<SaveResult> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  const input = productSchema.safeParse(rawInput);
  if (!id.success) return { ok: false, error: "Бараа олдсонгүй." };
  if (!input.success) {
    const fieldErrors: Partial<Record<ProductFormField, string>> = {};
    for (const i of input.error.issues)
      fieldErrors[i.path[0] as ProductFormField] ??= i.message;
    return { ok: false, error: "Тэмдэглэсэн хэсгийг засна уу.", fieldErrors };
  }
  if (input.data.images.some((i) => ![i.sm, i.md, i.lg].every(isOwnImage))) {
    return {
      ok: false,
      error: "Зургийн хаяг буруу байна.",
      fieldErrors: { images: "Зургаа дахин оруулна уу." },
    };
  }

  try {
    const saved = await saveProduct(id.data, input.data);
    updateTag(CATALOG_TAG); // дэлгүүр шууд шинэчлэгдэнэ
    return { ok: true, id: saved };
  } catch (e) {
    if (e instanceof ProductError) return { ok: false, error: e.message };
    console.error("saveProduct failed", e);
    return { ok: false, error: "Хадгалахад алдаа гарлаа. Дахин оролдоно уу." };
  }
}

export type UploadResult =
  { ok: true; image: ProductImageInput } | { ok: false; error: string };

const SIZES = [
  ["sm", 480, 76],
  ["md", 960, 78],
  ["lg", 1600, 80],
] as const;

/** Нэг зургийг шалгаж, WebP 3 хэмжээ болгож хадгална. EXIF (байршил гэх мэт) устна. */
export async function uploadImageAction(
  formData: FormData,
): Promise<UploadResult> {
  await requireAdmin();
  if (productMode() === "none" || !storageReady()) {
    return {
      ok: false,
      error: "Зургийн хадгалалт (Cloudflare R2) тохируулаагүй байна.",
    };
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, error: "Зураг сонгоно уу." };
  if (file.size > 4 * 1024 * 1024)
    return { ok: false, error: "Зураг хэт том байна." };

  try {
    // Файлын нэр, төрөлд итгэхгүй — агуулгаас нь таньж уншина
    const source = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 50_000_000,
    }).rotate();
    const { format } = await source.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) {
      return { ok: false, error: "JPG, PNG эсвэл WebP зураг оруулна уу." };
    }
    const outputs = await Promise.all(
      SIZES.map(([, width, quality]) =>
        source
          .clone()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality })
          .toBuffer({ resolveWithObject: true }),
      ),
    );
    const key = randomBytes(12).toString("hex");
    const [sm, md, lg] = await Promise.all(
      outputs.map((o, i) => putImage(`${key}-${SIZES[i][0]}.webp`, o.data)),
    );
    const { width, height } = outputs[2].info;
    return { ok: true, image: { alt: "", width, height, sm, md, lg } };
  } catch (e) {
    console.error("uploadImage failed", e);
    return {
      ok: false,
      error: "Энэ зургийг хадгалж чадсангүй. Өөр зураг оруулж үзнэ үү.",
    };
  }
}
