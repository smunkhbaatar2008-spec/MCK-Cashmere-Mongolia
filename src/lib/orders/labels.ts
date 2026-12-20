/** Захиалгын төлөвийн монгол нэр, өнгө (статус өнгө нь үргэлж бичигтэй хамт). */
export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export const PAYMENT_STATUSES = ["UNPAID", "PAID", "REFUNDED"] as const;

export type OrderStatusId = (typeof ORDER_STATUSES)[number];
export type PaymentStatusId = (typeof PAYMENT_STATUSES)[number];

export const ORDER_STATUS: Record<
  OrderStatusId,
  { label: string; dot: string }
> = {
  PENDING: { label: "Төлбөр хүлээгдэж байна", dot: "bg-tone-warn" },
  CONFIRMED: { label: "Баталгаажсан", dot: "bg-[#5aa9e6]" },
  SHIPPED: { label: "Хүргэлтэд гарсан", dot: "bg-[#e8693a]" },
  DELIVERED: { label: "Хүргэгдсэн", dot: "bg-[#53c556]" },
  CANCELLED: { label: "Цуцлагдсан", dot: "bg-[#9c9d98]" },
};

export const PAYMENT_STATUS: Record<PaymentStatusId, string> = {
  UNPAID: "Төлөөгүй",
  PAID: "Төлсөн",
  REFUNDED: "Буцаасан",
};
