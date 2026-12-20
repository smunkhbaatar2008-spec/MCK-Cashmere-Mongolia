import "server-only";

import { cookies } from "next/headers";

import type { ImageAsset } from "@/content/images";
import { getCatalog } from "@/lib/catalog/source";
import type { Catalog } from "@/lib/catalog/types";

import {
  CART_COOKIE,
  type CartLine,
  cartSchema,
  lineKey,
  MAX_QTY,
} from "./schema";

/** Хүргэлтийн төлбөр. Брэнд нөхцлөө тодорхойлох хүртэл 0 (дэлгэц дээр "ЖИШЭЭ"). */
export const DELIVERY_FEE = 0;

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

/** Cookie-оос сагсыг уншина. Эвдэрсэн/хуурамч утга → хоосон сагс (алдаа шидэхгүй). */
export async function readCart(): Promise<CartLine[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = cartSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    // Давхардсан мөрийг нэгтгэнэ
    const map = new Map<string, CartLine>();
    for (const l of parsed.data) {
      const k = lineKey(l);
      const prev = map.get(k);
      map.set(k, prev ? { ...prev, q: Math.min(prev.q + l.q, MAX_QTY) } : l);
    }
    return [...map.values()];
  } catch {
    return [];
  }
}

/** Зөвхөн Server Action дотроос дуудна (cookie бичих). */
export async function writeCart(lines: CartLine[]): Promise<void> {
  const store = await cookies();
  if (lines.length === 0) store.delete(CART_COOKIE);
  else store.set(CART_COOKIE, JSON.stringify(lines), COOKIE_OPTIONS);
}

export async function cartCount(): Promise<number> {
  return (await readCart()).reduce((s, l) => s + l.q, 0);
}

export type CartItem = {
  key: string;
  slug: string;
  name: string;
  categoryName: string;
  image: ImageAsset | undefined;
  colorName: string;
  colorHex: string;
  size: string;
  /** Сагсанд хадгалагдсан тоо */
  requested: number;
  /** Үлдэгдэлд тааруулсан тоо (тооцоонд үүнийг ашиглана) */
  quantity: number;
  stock: number;
  /** Нэгжийн үнэ — сервер каталогоос */
  unitPrice: number;
  lineTotal: number;
};

export type CartView = {
  isSample: boolean;
  items: CartItem[];
  /** Каталогт байхгүй болсон мөрүүд (устгагдсан бараа гэх мэт) */
  missing: number;
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  /** Үлдэгдэл хүрэлцэхгүй мөр байгаа эсэх */
  hasStockIssue: boolean;
};

/** Сагсны мөр бүрийг каталогтой тулгаж үнэ, үлдэгдлийг СЕРВЕР дээр тооцно. */
export function resolveCart(lines: CartLine[], catalog: Catalog): CartView {
  const items: CartItem[] = [];
  let missing = 0;
  for (const l of lines) {
    const product = catalog.products.find((p) => p.slug === l.s);
    const variant = product?.variants.find(
      (v) => v.colorName === l.c && v.size === l.z,
    );
    if (!product || !variant) {
      missing++;
      continue;
    }
    const quantity = Math.min(l.q, variant.stock);
    items.push({
      key: lineKey(l),
      slug: product.slug,
      name: product.name,
      categoryName: product.category.name,
      image: product.images[0],
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      size: variant.size,
      requested: l.q,
      quantity,
      stock: variant.stock,
      unitPrice: product.price,
      lineTotal: product.price * quantity,
    });
  }
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return {
    isSample: catalog.isSample,
    items,
    missing,
    count,
    subtotal,
    deliveryFee: count > 0 ? DELIVERY_FEE : 0,
    total: subtotal + (count > 0 ? DELIVERY_FEE : 0),
    hasStockIssue: items.some((i) => i.quantity < i.requested),
  };
}

export async function getCartView(): Promise<CartView> {
  const [lines, catalog] = await Promise.all([readCart(), getCatalog()]);
  return resolveCart(lines, catalog);
}
