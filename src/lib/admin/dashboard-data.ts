import "server-only";

import { mulberry32 } from "@/lib/random";

import { STAGE_LABELS, type DailyPoint, type DashboardData } from "./dashboard-types";

/**
 * Тоймын өгөгдөл.
 *
 * ОДООГООР: өгөгдлийн сан холбогдоогүй тул ЖИШЭЭ (симуляц) өгөгдөл үүсгэнэ.
 * Тоо бүр бодит биш — `isSample: true` тул дэлгэц дээр "ЖИШЭЭ" гэж тэмдэглэгдэнэ.
 * 2–4-р үе шатанд энэ функцийг Prisma query-ээр солино (буцаах бүтэц хэвээр).
 */
export async function getDashboardData(now: Date): Promise<DashboardData> {
  return buildSampleData(now);
}

const SAMPLE_PRODUCTS = [
  { name: "Сүлжмэл цамц (ЖИШЭЭ)", price: 389_000 },
  { name: "Өндөр захтай цамц (ЖИШЭЭ)", price: 459_000 },
  { name: "Ороолт (ЖИШЭЭ)", price: 189_000 },
  { name: "Малгай (ЖИШЭЭ)", price: 129_000 },
  { name: "Бээлий (ЖИШЭЭ)", price: 99_000 },
];

/** Өдрийн доторх захиалгын хуваарилалт (оройн 20–22 цагт оргилдог гэж таамагласан). */
const HOUR_WEIGHT = [
  0.2, 0.1, 0.05, 0.05, 0.05, 0.1, 0.3, 0.6, 1, 1.3, 1.5, 1.6, 1.9, 1.7, 1.5, 1.4, 1.5, 1.7, 2, 2.4,
  2.9, 3.1, 2.4, 1.1,
];
/** Даваа..Ням — амралтын өдрүүдэд илүү */
const WEEKDAY_WEIGHT = [0.85, 0.8, 0.9, 0.95, 1.15, 1.35, 1.2];

function ubDateKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(d);
}

function buildSampleData(now: Date): DashboardData {
  const rand = mulberry32(42);
  const days = 180;
  const daily: DailyPoint[] = [];
  const productWeights = [1.4, 1, 1.2, 0.7, 0.5];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const weekday = (d.getUTCDay() + 6) % 7;
    const trend = 1 + (days - i) / days; // аажмаар өсөх
    const season = d.getUTCMonth() === 11 ? 1.35 : 1; // 12-р сар
    const base = 9 * trend * season * WEEKDAY_WEIGHT[weekday];
    const orders = Math.max(1, Math.round(base * (0.75 + rand() * 0.5)));

    const hours = new Array<number>(24).fill(0);
    const hourTotal = HOUR_WEIGHT.reduce((a, b) => a + b, 0);
    let placed = 0;
    for (let h = 0; h < 24; h++) {
      const n = Math.round((orders * HOUR_WEIGHT[h]) / hourTotal + (rand() - 0.5) * 0.8);
      const v = Math.max(0, Math.min(n, orders - placed));
      hours[h] = v;
      placed += v;
    }
    hours[21] += orders - placed;

    const unitsByProduct = productWeights.map((w) =>
      Math.max(0, Math.round(orders * 0.3 * w * (0.6 + rand() * 0.8))),
    );
    const revenue = unitsByProduct.reduce((sum, u, idx) => sum + u * SAMPLE_PRODUCTS[idx].price, 0);

    daily.push({ date: ubDateKey(d), revenue, orders, hours, unitsByProduct });
  }

  return {
    isSample: true,
    daily,
    products: SAMPLE_PRODUCTS,
    stages: [
      { key: "new", label: STAGE_LABELS.new, count: 7 },
      { key: "preparing", label: STAGE_LABELS.preparing, count: 12 },
      { key: "shipping", label: STAGE_LABELS.shipping, count: 9 },
      { key: "delivered", label: STAGE_LABELS.delivered, count: 46 },
    ],
    lowStock: [
      { name: "Сүлжмэл цамц (ЖИШЭЭ)", variant: "Саарал · M", left: 0, threshold: 5 },
      { name: "Ороолт (ЖИШЭЭ)", variant: "Улбар", left: 2, threshold: 5 },
      { name: "Өндөр захтай цамц (ЖИШЭЭ)", variant: "Цагаан · S", left: 3, threshold: 5 },
    ],
    recentOrders: Array.from({ length: 8 }, (_, i) => ({
      id: `ЖИШЭЭ-${String(1048 - i).padStart(4, "0")}`,
      items: 1 + Math.floor(rand() * 3),
      total: Math.round((99_000 + rand() * 700_000) / 1000) * 1000,
      minutesAgo: Math.round(i * 9 + rand() * 7),
      stage: (["new", "new", "preparing", "preparing", "shipping", "delivered", "delivered", "delivered"] as const)[i],
    })),
  };
}
