import "server-only";

import type { ImageAsset } from "@/content/images";
import { buildSampleCatalog } from "@/lib/catalog/sample-data";
import type { Catalog, Variant } from "@/lib/catalog/types";
import { jsonStore } from "@/lib/dev-store";

import type { ProductStatusId } from "./schema";

/*
 * Хөгжүүлэлтийн каталог: `.data/catalog.json`. Анхны өөрчлөлтийн үед ЖИШЭЭ бараагаар дүүргэнэ,
 * ингэснээр өгөгдлийн сангүйгээр ч бараа нэмэх, засах, үлдэгдлийг бодитоор туршина.
 */
export type FileProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  composition: string | null;
  care: string | null;
  price: number;
  status: ProductStatusId;
  isNew: boolean;
  category: string;
  images: ImageAsset[];
  variants: Variant[];
  createdAt: string;
  /** ЖИШЭЭ каталогоос ирсэн */
  seed: boolean;
};
export type FileCatalog = {
  categories: { slug: string; name: string; description: string | null }[];
  products: FileProduct[];
};

function seed(): FileCatalog {
  const s = buildSampleCatalog();
  return {
    categories: s.categories.map(({ slug, name, description }) => ({
      slug,
      name,
      description,
    })),
    products: s.products.map((p) => ({
      ...p,
      id: p.slug,
      category: p.category.slug,
      status: "ACTIVE",
      seed: true,
    })),
  };
}

export const catalogFile = jsonStore<FileCatalog>("catalog.json", seed);

/** Дэлгүүрт харагдах каталог. Файл үүсээгүй бол null (ЖИШЭЭ каталог хэвээр). */
export async function readFileCatalog(): Promise<Catalog | null> {
  const data = await catalogFile.readExisting();
  if (!data) return null;
  const active = data.products.filter((p) => p.status === "ACTIVE");
  const names = new Map(data.categories.map((c) => [c.slug, c.name]));
  return {
    isSample: active.some((p) => p.seed),
    categories: data.categories
      .map((c) => ({
        ...c,
        productCount: active.filter((p) => p.category === c.slug).length,
      }))
      .filter((c) => c.productCount > 0),
    products: active
      .map((p) => ({
        slug: p.slug,
        name: p.name,
        description: p.description,
        composition: p.composition,
        care: p.care,
        price: p.price,
        isNew: p.isNew,
        createdAt: p.createdAt,
        category: {
          slug: p.category,
          name: names.get(p.category) ?? p.category,
        },
        images: p.images,
        variants: p.variants,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

type StockLine = {
  slug: string;
  colorName: string;
  size: string;
  quantity: number;
};

/** Үлдэгдлийг хасна (sign = -1) эсвэл буцаана (+1). Хүрэлцэхгүй бол юуг ч өөрчлөхгүй, false. */
export function moveFileStock(
  lines: StockLine[],
  sign: 1 | -1,
): Promise<boolean> {
  return catalogFile.mutate((data) => {
    const found = lines.map((l) => ({
      l,
      v: data.products
        .find((p) => p.slug === l.slug)
        ?.variants.find(
          (v) => v.colorName === l.colorName && v.size === l.size,
        ),
    }));
    if (sign === -1 && found.some(({ l, v }) => !v || v.stock < l.quantity))
      return false;
    for (const { l, v } of found) if (v) v.stock += sign * l.quantity;
    return true;
  });
}
