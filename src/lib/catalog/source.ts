import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getDb } from "@/lib/db";
import { readFileCatalog } from "@/lib/products/file-store";

import { buildSampleCatalog } from "./sample-data";
import type { Catalog, Product } from "./types";

/** Кэшийн шошго — админ бараа засахад `updateTag(CATALOG_TAG)` дуудаж шинэчилнэ (4-р үе шат). */
export const CATALOG_TAG = "catalog";

/**
 * Идэвхтэй бүх бараа, ангиллыг нэг дор уншиж кэшлэнэ.
 *
 * Яагаад бүгдийг нэг дор вэ: ноолуурын дэлгүүрт бараа хэдэн зуугаас хэтрэхгүй. Нэг кэштэй
 * уншилтаар шүүлтүүр, хайлт, эрэмбэлэлтийг сервер дээр санах ойд хийх нь өгөгдлийн сан руу
 * хүсэлт бүрт олон query явуулахаас хурдан бөгөөд хямд (Neon-ы үнэгүй багцад тохиромжтой).
 * Бараа 1000 давбал энэ функцийг өгөгдлийн сангийн хуудаслалттай query-ээр солино.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const db = getDb();
  if (!db) {
    // Хөгжүүлэлтийн үед админаас зассан локал каталог байвал түүнийг, үгүй бол ЖИШЭЭ
    const local = process.env.NODE_ENV === "production" ? null : await readFileCatalog();
    return local ?? buildSampleCatalog();
  }

  const [categories, rows] = await Promise.all([
    db.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
    }),
    db.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { slug: true, name: true } },
        images: { orderBy: { sortOrder: "asc" } },
        variants: { select: { colorName: true, colorHex: true, size: true, stock: true } },
      },
    }),
  ]);

  const products: Product[] = rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    description: r.description,
    composition: r.composition,
    care: r.care,
    price: r.price,
    isNew: r.isNew,
    createdAt: r.createdAt.toISOString(),
    category: r.category,
    images: r.images.map((img) => ({
      alt: img.alt,
      width: img.width,
      height: img.height,
      src: { sm: img.srcSm, md: img.srcMd, lg: img.srcLg },
      source: "r2",
      placeholder: false,
    })),
    variants: r.variants,
  }));

  return {
    isSample: false,
    categories: categories
      .filter((c) => c._count.products > 0)
      .map((c) => ({ slug: c.slug, name: c.name, description: c.description, productCount: c._count.products })),
    products,
  };
}

export async function getProduct(slug: string): Promise<{ product: Product; isSample: boolean } | null> {
  const catalog = await getCatalog();
  const product = catalog.products.find((p) => p.slug === slug);
  return product ? { product, isSample: catalog.isSample } : null;
}
