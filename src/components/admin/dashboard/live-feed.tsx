"use client";

import { useEffect, useState } from "react";

import { STAGE_LABELS, type DashboardData } from "@/lib/admin/dashboard-types";
import { formatMNT } from "@/lib/format";

import { useReducedMotion } from "./hooks";

type Order = DashboardData["recentOrders"][number];

function ago(min: number) {
  if (min < 1) return "дөнгөж сая";
  if (min < 60) return `${min} мин өмнө`;
  return `${Math.floor(min / 60)} цаг өмнө`;
}

/**
 * Сүүлийн захиалгууд. ЖИШЭЭ горимд жагсаалт хэдэн секунд тутамд "шинэ захиалга ирэх"
 * мэт эргэлдэнэ (зөвхөн харагдах байдлыг үзүүлэх зорилготой). Хөдөлгөөн багасгах горимд зогсонги.
 */
export function LiveFeed({ orders, simulate }: { orders: Order[]; simulate: boolean }) {
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (!simulate || reduced || orders.length < 2) return;
    const id = window.setInterval(() => setOffset((o) => o + 1), 4200);
    return () => window.clearInterval(id);
  }, [simulate, reduced, orders.length]);

  const n = orders.length;
  const visible = Array.from({ length: Math.min(6, n) }, (_, i) => {
    const src = orders[(((i - offset) % n) + n) % n];
    return { ...src, key: `${src.id}-${offset - i}`, minutesAgo: i === 0 && offset > 0 ? 0 : src.minutesAgo };
  });

  return (
    <ol className="divide-y divide-border/60" aria-live="off">
      {visible.map((o, i) => (
        <li key={o.key} className={i === 0 && offset > 0 ? "viz-slide-in" : undefined}>
          <div className="flex items-center gap-3 py-3 text-sm">
            <span
              aria-hidden
              className={`size-2 shrink-0 rounded-full ${o.stage === "new" ? "viz-pulse bg-[var(--viz-series)]" : "bg-[var(--viz-muted)]"}`}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-snow tabular-nums">{o.id}</p>
              <p className="text-xs text-[var(--viz-ink-2)]">
                {o.items} бараа · {STAGE_LABELS[o.stage]} · {ago(o.minutesAgo)}
              </p>
            </div>
            <span className="shrink-0 font-semibold text-cloud tabular-nums">{formatMNT(o.total)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
