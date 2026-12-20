"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/dal";
import { CATALOG_TAG } from "@/lib/catalog/source";
import { OrderError, updateOrderStatus } from "@/lib/orders/admin";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/orders/labels";

export type OrderUpdateState = { ok?: boolean; error?: string; at?: number };

const schema = z.object({
  id: z.string().min(10).max(40),
  status: z.enum(ORDER_STATUSES),
  paymentStatus: z.enum(PAYMENT_STATUSES),
});

/**
 * Захиалгын төлөв, төлбөрийн төлвийг өөрчлөх. Админ эрхийг ЭНД дахин шалгана.
 * Цуцлахад үлдэгдлийг буцааж нэмнэ; цуцлагдсан захиалгыг дахин нээхгүй
 * (үлдэгдэл давхар хасагдахаас сэргийлнэ).
 */
export async function updateOrder(
  _prev: OrderUpdateState,
  formData: FormData,
): Promise<OrderUpdateState> {
  await requireAdmin();
  const parsed = schema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    paymentStatus: formData.get("paymentStatus"),
  });
  if (!parsed.success) return { error: "Утга буруу байна.", at: Date.now() };

  try {
    const restocked = await updateOrderStatus(parsed.data);
    // Цуцалбал үлдэгдэл буцаж нэмэгдэнэ → дэлгүүрийн кэшийг шинэчилнэ
    if (restocked) updateTag(CATALOG_TAG);
    else refresh();
    return { ok: true, at: Date.now() };
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message, at: Date.now() };
    console.error("updateOrder failed", e);
    return { error: "Хадгалахад алдаа гарлаа.", at: Date.now() };
  }
}
