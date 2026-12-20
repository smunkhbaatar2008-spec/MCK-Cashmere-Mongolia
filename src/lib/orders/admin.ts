import "server-only";

import { localStore, storeMode } from "@/lib/customers/store";
import { getDb } from "@/lib/db";
import { moveFileStock } from "@/lib/products/file-store";

import {
  ORDER_STATUSES,
  type OrderStatusId,
  type PaymentStatusId,
} from "./labels";

/** Админы захиалгын жагсаалт, төлөв өөрчлөх (DB эсвэл локал файл). */

export type AdminOrder = {
  id: string;
  number: string;
  status: OrderStatusId;
  paymentStatus: PaymentStatusId;
  customerName: string;
  phone: string;
  email: string | null;
  city: string;
  district: string;
  address: string;
  note: string | null;
  total: number;
  createdAt: Date;
  items: {
    productName: string;
    colorName: string;
    size: string;
    unitPrice: number;
    quantity: number;
  }[];
};

type Page = {
  orders: AdminOrder[];
  total: number;
  counts: Record<OrderStatusId, number>;
  all: number;
};

export async function listOrders(opts: {
  status?: OrderStatusId;
  page: number;
  pageSize: number;
}): Promise<Page> {
  const counts = Object.fromEntries(
    ORDER_STATUSES.map((s) => [s, 0]),
  ) as Record<OrderStatusId, number>;
  const skip = (opts.page - 1) * opts.pageSize;
  const db = getDb();
  let orders: AdminOrder[] = [];

  if (db) {
    const [rows, groups] = await Promise.all([
      db.order.findMany({
        where: opts.status ? { status: opts.status } : {},
        orderBy: { createdAt: "desc" },
        skip,
        take: opts.pageSize,
        include: { items: true },
      }),
      db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    orders = rows;
    for (const g of groups) counts[g.status] = g._count._all;
  } else if (storeMode() === "file") {
    const rows = (await localStore.read()).orders;
    for (const o of rows) counts[o.status]++;
    orders = rows
      .filter((o) => !opts.status || o.status === opts.status)
      .slice(skip, skip + opts.pageSize)
      .map((o) => ({ ...o, createdAt: new Date(o.createdAt) }));
  }
  const all = Object.values(counts).reduce((s, n) => s + n, 0);
  return {
    orders,
    total: opts.status ? counts[opts.status] : all,
    counts,
    all,
  };
}

/** Хэрэглэгчид шууд харуулж болох алдаа */
export class OrderError extends Error {}

/**
 * Төлөв, төлбөрийг өөрчилнө. Цуцлахад үлдэгдлийг буцааж нэмнэ (true буцаана).
 * Цуцлагдсан захиалгыг дахин нээхгүй — үлдэгдэл давхар тооцогдохоос сэргийлнэ.
 */
export async function updateOrderStatus(input: {
  id: string;
  status: OrderStatusId;
  paymentStatus: PaymentStatusId;
}): Promise<boolean> {
  const { id, status, paymentStatus } = input;
  const check = (current: OrderStatusId | undefined) => {
    if (!current) throw new OrderError("Захиалга олдсонгүй.");
    if (current === "CANCELLED" && status !== "CANCELLED") {
      throw new OrderError("Цуцлагдсан захиалгыг дахин нээх боломжгүй.");
    }
    return status === "CANCELLED" && current !== "CANCELLED";
  };

  const db = getDb();
  if (db) {
    return db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        select: {
          status: true,
          items: { select: { variantId: true, quantity: true } },
        },
      });
      const restock = check(order?.status);
      if (restock) {
        // Зэрэг хоёр удаа цуцалсан ч үлдэгдэл нэг л удаа буцна
        const won = await tx.order.updateMany({
          where: { id, status: { not: "CANCELLED" } },
          data: { status: "CANCELLED" },
        });
        if (won.count !== 1)
          throw new OrderError("Захиалга аль хэдийн цуцлагдсан байна.");
        for (const item of order!.items) {
          if (!item.variantId) continue;
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      await tx.order.update({ where: { id }, data: { status, paymentStatus } });
      return restock;
    });
  }

  if (storeMode() === "none")
    throw new OrderError("Өгөгдлийн сан холбогдоогүй.");
  const { restock, items } = await localStore.mutate((d) => {
    const order = d.orders.find((o) => o.id === id);
    const restock = check(order?.status);
    Object.assign(order!, { status, paymentStatus });
    return { restock, items: order!.items };
  });
  if (restock)
    await moveFileStock(
      items.map((i) => ({ ...i, slug: i.productSlug })),
      1,
    );
  return restock;
}
