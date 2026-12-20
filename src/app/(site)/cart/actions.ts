"use server";

import { z } from "zod";

import { lineKey, MAX_LINES, MAX_QTY } from "@/lib/cart/schema";
import { readCart, writeCart } from "@/lib/cart/server";
import { getCatalog } from "@/lib/catalog/source";

export type AddToCartState = {
  status: "idle" | "added" | "error";
  message?: string;
  /** Сагсан дахь нийт ширхэг (амжилттай үед) */
  count?: number;
  /** Ижил хариуг ялгах (дахин дарахад мэдэгдэл шинэчлэгдэнэ) */
  at?: number;
};

const addSchema = z.object({
  slug: z.string().min(1).max(120),
  color: z.string().min(1).max(60),
  size: z.string().min(1, "Хэмжээгээ сонгоно уу.").max(30),
  qty: z.coerce.number().int().min(1).max(MAX_QTY),
});

/** Сагсанд нэмэх. Бараа, хувилбар, үлдэгдлийг сервер дээр шалгана. */
export async function addToCart(
  _prev: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  const parsed = addSchema.safeParse({
    slug: formData.get("slug"),
    color: formData.get("color"),
    size: formData.get("size") ?? "",
    qty: formData.get("qty") ?? 1,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Сонголтоо шалгана уу.",
      at: Date.now(),
    };
  }
  const { slug, color, size, qty } = parsed.data;

  const { products } = await getCatalog();
  const variant = products
    .find((p) => p.slug === slug)
    ?.variants.find((v) => v.colorName === color && v.size === size);
  if (!variant)
    return { status: "error", message: "Энэ бараа олдсонгүй.", at: Date.now() };
  if (variant.stock <= 0)
    return {
      status: "error",
      message: "Энэ хувилбар дууссан байна.",
      at: Date.now(),
    };

  const lines = await readCart();
  const key = lineKey({ s: slug, c: color, z: size });
  const existing = lines.find((l) => lineKey(l) === key);
  const limit = Math.min(variant.stock, MAX_QTY);
  const current = existing?.q ?? 0;
  if (current >= limit) {
    return {
      status: "error",
      message: `Сагсанд аль хэдийн ${current} ширхэг байна — нэмж болох дээд хэмжээ.`,
      at: Date.now(),
    };
  }
  if (!existing && lines.length >= MAX_LINES) {
    return { status: "error", message: "Сагс дүүрсэн байна.", at: Date.now() };
  }

  const nextQty = Math.min(current + qty, limit);
  const next = existing
    ? lines.map((l) => (lineKey(l) === key ? { ...l, q: nextQty } : l))
    : [...lines, { s: slug, c: color, z: size, q: nextQty }];
  await writeCart(next);

  return {
    status: "added",
    message:
      nextQty < current + qty
        ? `Үлдэгдэл хүрэлцээгүй тул ${nextQty} ширхэг болголоо.`
        : "Сагсанд нэмэгдлээ.",
    count: next.reduce((s, l) => s + l.q, 0),
    at: Date.now(),
  };
}

const updateSchema = z.object({
  key: z.string().min(1).max(220),
  qty: z.coerce.number().int().min(0).max(MAX_QTY),
});

/** Тоо ширхэг өөрчлөх (0 = хасах). Үлдэгдлээс хэтрэхгүй. */
export async function updateCartLine(formData: FormData): Promise<void> {
  const parsed = updateSchema.safeParse({
    key: formData.get("key"),
    qty: formData.get("qty"),
  });
  if (!parsed.success) return;
  const { key, qty } = parsed.data;
  const lines = await readCart();
  const line = lines.find((l) => lineKey(l) === key);
  if (!line) return;
  if (qty === 0) {
    await writeCart(lines.filter((l) => lineKey(l) !== key));
    return;
  }
  const { products } = await getCatalog();
  const stock =
    products
      .find((p) => p.slug === line.s)
      ?.variants.find((v) => v.colorName === line.c && v.size === line.z)
      ?.stock ?? 0;
  const q = Math.max(1, Math.min(qty, stock, MAX_QTY));
  await writeCart(lines.map((l) => (lineKey(l) === key ? { ...l, q } : l)));
}

/** Каталогт байхгүй болсон, үлдэгдэлгүй мөрүүдийг цэвэрлэж, тоог үлдэгдэлд тааруулна. */
export async function fixCart(): Promise<void> {
  const [lines, { products }] = await Promise.all([readCart(), getCatalog()]);
  const next = lines.flatMap((l) => {
    const stock =
      products
        .find((p) => p.slug === l.s)
        ?.variants.find((v) => v.colorName === l.c && v.size === l.z)?.stock ??
      0;
    return stock > 0 ? [{ ...l, q: Math.min(l.q, stock) }] : [];
  });
  await writeCart(next);
}
