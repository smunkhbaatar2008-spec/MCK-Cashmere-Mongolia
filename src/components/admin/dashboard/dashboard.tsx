"use client";

import { useMemo, useState } from "react";

import type { DashboardData } from "@/lib/admin/dashboard-types";
import { compactNumber, formatMNT, formatNumber, longDate } from "@/lib/format";
import { cn } from "@/lib/utils";

import { CommandBar } from "./command-bar";
import { HourHeatmap } from "./hour-heatmap";
import { DataTable, HudCard } from "./hud-card";
import { KpiTile } from "./kpi-tile";
import { LiveFeed } from "./live-feed";
import { LowStock } from "./low-stock";
import { ProductBars } from "./product-bars";
import { RevenueChart } from "./revenue-chart";
import { StageBar } from "./stage-bar";

const RANGES = [
  { days: 7, label: "7 хоног" },
  { days: 30, label: "30 хоног" },
  { days: 90, label: "90 хоног" },
] as const;

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const change = (now: number, before: number) => (before === 0 ? 0 : (now - before) / before);

/** Утгуудыг `n` хэсэгт хувааж нийлбэрлэнэ (спарклайнд 12 цэг). */
function bucket(values: number[], n = 12): number[] {
  const size = values.length / n;
  return Array.from({ length: n }, (_, i) => sum(values.slice(Math.round(i * size), Math.round((i + 1) * size))));
}

/** "2026-12-15" → 0 (Даваа) … 6 (Ням) */
function weekday(iso: string) {
  return (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function Dashboard({ data }: { data: DashboardData }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["days"]>(30);

  const view = useMemo(() => {
    const cur = data.daily.slice(-range);
    const prev = data.daily.slice(-range * 2, -range);
    const revenue = sum(cur.map((d) => d.revenue));
    const orders = sum(cur.map((d) => d.orders));
    const prevRevenue = sum(prev.map((d) => d.revenue));
    const prevOrders = sum(prev.map((d) => d.orders));
    const aov = orders ? revenue / orders : 0;
    const prevAov = prevOrders ? prevRevenue / prevOrders : 0;

    const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
    for (const d of cur) d.hours.forEach((v, h) => (grid[weekday(d.date)][h] += v));

    const products = data.products
      .map((p, i) => {
        const units = sum(cur.map((d) => d.unitsByProduct[i] ?? 0));
        return { name: p.name, units, revenue: units * p.price };
      })
      .sort((a, b) => b.units - a.units);

    return {
      cur,
      revenue,
      orders,
      aov,
      deltas: { revenue: change(revenue, prevRevenue), orders: change(orders, prevOrders), aov: change(aov, prevAov) },
      trends: {
        revenue: bucket(cur.map((d) => d.revenue)),
        orders: bucket(cur.map((d) => d.orders)),
        aov: bucket(cur.map((d) => d.revenue)).map((r, i, arr) => {
          const o = bucket(cur.map((d) => d.orders))[i];
          return o ? r / o : arr[i];
        }),
      },
      grid,
      products,
    };
  }, [data, range]);

  const pending = data.stages.filter((s) => s.key === "new" || s.key === "preparing").reduce((a, s) => a + s.count, 0);
  const vs = `өмнөх ${range} хоногоос`;
  const animKey = String(range);

  return (
    <div className="viz space-y-3">
      {data.isSample && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border border-[var(--viz-warning)]/40 bg-[var(--viz-warning)]/10 px-4 py-3 text-sm">
          <span className="font-bold tracking-[0.18em] text-[var(--viz-warning)]">▲ ЖИШЭЭ ӨГӨГДӨЛ</span>
          <span className="text-cloud">
            Бүх тоо зохиомол. Өгөгдлийн сан холбогдоход бодит захиалгаар автоматаар солигдоно.
          </span>
        </div>
      )}

      <CommandBar
        systems={[
          { label: "Сайт", ok: true, detail: "ажиллаж байна" },
          { label: "Өгөгдлийн сан", ok: !data.isSample, detail: data.isSample ? "холбогдоогүй" : "холбогдсон" },
          { label: "Төлбөр", ok: false, detail: "3-р үе шатанд" },
        ]}
      />

      {/* Шүүлтүүр — бүх график, тоог нэг дор хамарна */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
        <div role="group" aria-label="Хугацаа" className="flex border border-border">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              aria-pressed={range === r.days}
              onClick={() => setRange(r.days)}
              className={cn(
                "h-10 px-4 text-sm transition-colors",
                range === r.days ? "bg-ember font-semibold text-night" : "text-cloud hover:bg-secondary hover:text-snow",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--viz-ink-2)]">
          {longDate(view.cur[0].date)} — {longDate(view.cur[view.cur.length - 1].date)}
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <KpiTile
          key={`rev-${animKey}`}
          hero
          label="Борлуулалт"
          value={view.revenue}
          format={formatMNT}
          compact={(n) => `${compactNumber(n)} ₮`}
          delta={view.deltas.revenue}
          deltaLabel={vs}
          trend={view.trends.revenue}
        />
        <KpiTile
          key={`ord-${animKey}`}
          label="Захиалга"
          value={view.orders}
          format={formatNumber}
          delta={view.deltas.orders}
          deltaLabel={vs}
          trend={view.trends.orders}
        />
        <KpiTile
          key={`aov-${animKey}`}
          label="Дундаж захиалга"
          value={view.aov}
          format={formatMNT}
          delta={view.deltas.aov}
          deltaLabel={vs}
          trend={view.trends.aov}
        />
        <KpiTile label="Хүлээгдэж буй" value={pending} format={formatNumber} note="Шинэ + бэлтгэж буй, одоогоор" />
        <KpiTile
          label="Дуусаж буй бараа"
          value={data.lowStock.length}
          format={formatNumber}
          note={`${data.lowStock.filter((s) => s.left === 0).length} нь бүр дууссан`}
        />
      </div>

      <HudCard
        title="Өдрийн борлуулалт"
        subtitle={`Төгрөгөөр, ${range} хоног · тасархай шугам = дундаж`}
        table={
          <DataTable
            head={["Огноо", "Борлуулалт", "Захиалга"]}
            rows={[...view.cur].reverse().map((d) => [longDate(d.date), formatMNT(d.revenue), d.orders])}
          />
        }
      >
        <RevenueChart animKey={animKey} points={view.cur.map((d) => ({ date: d.date, value: d.revenue, orders: d.orders }))} />
      </HudCard>

      <div className="grid gap-3 lg:grid-cols-5">
        <HudCard
          className="lg:col-span-3"
          title="Захиалга ирэх цаг"
          subtitle={`Долоо хоногийн өдөр × цаг, ${range} хоногийн нийлбэр`}
          table={
            <DataTable
              head={["Өдөр", ...Array.from({ length: 24 }, (_, h) => String(h))]}
              rows={view.grid.map((row, d) => [["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"][d], ...row])}
            />
          }
        >
          <HourHeatmap key={animKey} grid={view.grid} />
        </HudCard>

        <HudCard
          className="lg:col-span-2"
          title="Захиалгын төлөв"
          subtitle="Одоогийн байдлаар"
          table={<DataTable head={["Төлөв", "Тоо"]} rows={data.stages.map((s) => [s.label, s.count])} />}
        >
          <StageBar stages={data.stages} />
        </HudCard>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <HudCard
          title="Шилдэг бараа"
          subtitle={`Зарагдсан ширхэг, ${range} хоног`}
          table={
            <DataTable
              head={["Бараа", "Ширхэг", "Борлуулалт"]}
              rows={view.products.map((p) => [p.name, p.units, formatMNT(p.revenue)])}
            />
          }
        >
          <ProductBars key={animKey} rows={view.products} />
        </HudCard>

        <HudCard title="Сүүлийн захиалга" subtitle={data.isSample ? "ЖИШЭЭ урсгал" : undefined}>
          <LiveFeed orders={data.recentOrders} simulate={data.isSample} />
        </HudCard>

        <HudCard title="Үлдэгдэл бага" subtitle={`${compactNumber(data.lowStock.length)} хувилбар анхаарал шаардлагатай`}>
          <LowStock items={data.lowStock} />
        </HudCard>
      </div>
    </div>
  );
}
