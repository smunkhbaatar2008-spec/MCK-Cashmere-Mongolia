import type { ImageAsset } from "@/content/images";

/** Каталогийн өгөгдлийн бүтэц — өгөгдлийн сан, ЖИШЭЭ хоёулаа энэ хэлбэрээр буцаана. */

export type Category = {
  slug: string;
  name: string;
  description: string | null;
  productCount: number;
};

export type Variant = {
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
};

export type Product = {
  slug: string;
  name: string;
  description: string;
  composition: string | null;
  care: string | null;
  /** Бүхэл төгрөг */
  price: number;
  isNew: boolean;
  /** ISO огноо — "Шинэ" эрэмбэлэлтэд */
  createdAt: string;
  category: { slug: string; name: string };
  images: ImageAsset[];
  variants: Variant[];
};

export type Catalog = {
  /** true бол ЖИШЭЭ каталог — дэлгэц дээр заавал тэмдэглэнэ */
  isSample: boolean;
  categories: Category[];
  products: Product[];
};

export type Color = { name: string; hex: string };

/** Хэмжээний стандарт дараалал (шүүлтүүр, сонголтод) */
export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "Нэг хэмжээ"];

export function productColors(p: Product): Color[] {
  const seen = new Map<string, string>();
  for (const v of p.variants) if (!seen.has(v.colorName)) seen.set(v.colorName, v.colorHex);
  return [...seen].map(([name, hex]) => ({ name, hex }));
}

export function productSizes(p: Product): string[] {
  const set = new Set(p.variants.map((v) => v.size));
  return SIZE_ORDER.filter((s) => set.has(s)).concat([...set].filter((s) => !SIZE_ORDER.includes(s)));
}

export function totalStock(p: Product): number {
  return p.variants.reduce((s, v) => s + v.stock, 0);
}
