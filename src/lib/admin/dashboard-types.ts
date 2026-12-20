/**
 * Админы тоймын өгөгдлийн бүтэц. Өгөгдлийн сан холбогдоход энэ бүтэц хэвээр,
 * зөвхөн өгөгдөл авдаг функц (`getDashboardData`) солигдоно.
 */

export type DailyPoint = {
  /** YYYY-MM-DD (Улаанбаатарын цагаар) */
  date: string;
  /** Борлуулалт, төгрөгөөр */
  revenue: number;
  orders: number;
  /** Тухайн өдрийн цаг (0–23) бүрийн захиалгын тоо */
  hours: number[];
  /** Бараа тус бүрийн зарагдсан ширхэг (topProducts-ийн дарааллаар) */
  unitsByProduct: number[];
};

export type OrderStage = "new" | "preparing" | "shipping" | "delivered";

export type DashboardData = {
  /** true бол ЖИШЭЭ (симуляц) өгөгдөл — дэлгэц дээр заавал тэмдэглэнэ. */
  isSample: boolean;
  /** Сүүлийн 180 хоног, хуучнаас шинэ рүү (90 хоногийг өмнөх үетэй харьцуулахад) */
  daily: DailyPoint[];
  products: { name: string; price: number }[];
  /** Одоогийн төлөв — хугацааны шүүлтүүрт хамаарахгүй */
  stages: { key: OrderStage; label: string; count: number }[];
  lowStock: { name: string; variant: string; left: number; threshold: number }[];
  recentOrders: { id: string; items: number; total: number; minutesAgo: number; stage: OrderStage }[];
};

export const STAGE_LABELS: Record<OrderStage, string> = {
  new: "Шинэ",
  preparing: "Бэлтгэж буй",
  shipping: "Хүргэлтэнд",
  delivered: "Хүргэгдсэн",
};
