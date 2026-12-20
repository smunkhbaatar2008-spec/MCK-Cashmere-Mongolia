import { z } from "zod";

import { productColors, productSizes, SIZE_ORDER, totalStock, type Color, type Product } from "./types";

/** Хуудас бүрт харуулах барааны тоо */
export const PAGE_SIZE = 12;

export const SORTS = [
  { value: "new", label: "Шинэ" },
  { value: "price-asc", label: "Үнэ ↑" },
  { value: "price-desc", label: "Үнэ ↓" },
] as const;
export type Sort = (typeof SORTS)[number]["value"];

/** URL-ийн query-г Zod-оор шалгаж, буруу утгыг үл тоомсорлоно (хэзээ ч алдаа шиддэггүй). */
const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const many = (v: unknown) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

const filtersSchema = z.object({
  q: z.preprocess(one, z.string().trim().max(80).catch("")).catch(""),
  color: z.preprocess(many, z.array(z.string().max(40)).max(10)).catch([]),
  size: z.preprocess(many, z.array(z.string().max(20)).max(10)).catch([]),
  sort: z.preprocess(one, z.enum(["new", "price-asc", "price-desc"])).catch("new"),
  page: z.preprocess(one, z.coerce.number().int().min(1).max(999)).catch(1),
  stock: z.preprocess(one, z.literal("1")).optional().catch(undefined),
});

export type Filters = z.infer<typeof filtersSchema>;

export function parseFilters(searchParams: Record<string, string | string[] | undefined>): Filters {
  return filtersSchema.parse(searchParams);
}

/** Filters → URL query (хоосон утгуудыг орхино) */
export function filtersToQuery(f: Partial<Filters>): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  for (const c of f.color ?? []) sp.append("color", c);
  for (const s of f.size ?? []) sp.append("size", s);
  if (f.stock) sp.set("stock", "1");
  if (f.sort && f.sort !== "new") sp.set("sort", f.sort);
  if (f.page && f.page > 1) sp.set("page", String(f.page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** Монгол, латин үсгийг харьцуулахад бэлтгэнэ */
function norm(s: string) {
  return s.toLocaleLowerCase("mn").normalize("NFKC");
}

export type Facet<T> = T & { count: number; active: boolean };

export type QueryResult = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
  facets: { colors: Facet<Color>[]; sizes: Facet<{ size: string }>[]; inStock: number };
};

/**
 * Шүүлт, хайлт, эрэмбэлэлт, хуудаслалт — бүгд сервер дээр.
 * Facet (өнгө/хэмжээний тоо) нь бусад шүүлтүүрийг харгалзан тоологдоно.
 */
export function queryProducts(all: Product[], f: Filters): QueryResult {
  const q = norm(f.q);
  const matchQ = (p: Product) =>
    !q || norm(p.name).includes(q) || norm(p.category.name).includes(q) || norm(p.description).includes(q);
  const matchColor = (p: Product) => f.color.length === 0 || p.variants.some((v) => f.color.includes(v.colorName));
  const matchSize = (p: Product) => f.size.length === 0 || p.variants.some((v) => f.size.includes(v.size));
  const matchStock = (p: Product) => !f.stock || totalStock(p) > 0;

  const base = all.filter(matchQ);
  const filtered = base.filter((p) => matchColor(p) && matchSize(p) && matchStock(p));

  const sorted = [...filtered].sort((a, b) => {
    if (f.sort === "price-asc") return a.price - b.price;
    if (f.sort === "price-desc") return b.price - a.price;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(f.page, pageCount);
  const items = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Facets
  const colorMap = new Map<string, { hex: string; count: number }>();
  for (const p of base.filter((p) => matchSize(p) && matchStock(p))) {
    for (const c of productColors(p)) {
      const e = colorMap.get(c.name) ?? { hex: c.hex, count: 0 };
      e.count++;
      colorMap.set(c.name, e);
    }
  }
  const sizeMap = new Map<string, number>();
  for (const p of base.filter((p) => matchColor(p) && matchStock(p))) {
    for (const s of productSizes(p)) sizeMap.set(s, (sizeMap.get(s) ?? 0) + 1);
  }

  return {
    items,
    total: sorted.length,
    page,
    pageCount,
    facets: {
      colors: [...colorMap]
        .map(([name, e]) => ({ name, hex: e.hex, count: e.count, active: f.color.includes(name) }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "mn")),
      sizes: [...sizeMap]
        .map(([size, count]) => ({ size, count, active: f.size.includes(size) }))
        .sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)),
      inStock: base.filter((p) => matchColor(p) && matchSize(p) && totalStock(p) > 0).length,
    },
  };
}
