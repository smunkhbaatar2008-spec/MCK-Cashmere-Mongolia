import { z } from "zod";

/**
 * Сагсны cookie-ийн бүтэц. Энд ЗӨВХӨН "аль бараа, ямар өнгө, хэмжээ, хэдэн ширхэг"
 * хадгална — үнийг хэзээ ч cookie-д хадгалахгүй, сервер каталогоос тооцно.
 */
export const CART_COOKIE = "mck_cart";
export const MAX_LINES = 30;
export const MAX_QTY = 10;

export const cartLineSchema = z.object({
  /** барааны slug */
  s: z.string().min(1).max(120),
  /** өнгө */
  c: z.string().min(1).max(60),
  /** хэмжээ */
  z: z.string().min(1).max(30),
  /** тоо ширхэг */
  q: z.number().int().min(1).max(MAX_QTY),
});

export type CartLine = z.infer<typeof cartLineSchema>;

export const cartSchema = z.array(cartLineSchema).max(MAX_LINES);

export function lineKey(l: Pick<CartLine, "s" | "c" | "z">): string {
  return `${l.s}::${l.c}::${l.z}`;
}
