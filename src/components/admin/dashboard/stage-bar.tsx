"use client";

import { useState } from "react";

import type { DashboardData } from "@/lib/admin/dashboard-types";

const FILL = ["var(--viz-stage-1)", "var(--viz-stage-2)", "var(--viz-stage-3)", "var(--viz-stage-4)"];
/** Будалт доторх бичиг: цайвар дээр бараан, бараан дээр цагаан */
const INK = ["#1c1a18", "#1c1a18", "#1c1a18", "#f3f2ef"];

/**
 * Захиалгын төлөв — нэг бүхэл, дарааллаар (шинэ → хүргэгдсэн), нэг өнгөний шатлал.
 * Өндөр сегментлэсэн зурвас: хувь нь дотор, нэрс нь доорх тайлбарт.
 */
export function StageBar({ stages }: { stages: DashboardData["stages"] }) {
  const total = stages.reduce((s, x) => s + x.count, 0);
  const [active, setActive] = useState<number | null>(null);

  return (
    <div>
      <p className="mb-4 flex items-baseline gap-2">
        <span className="text-[2rem] leading-none font-semibold tracking-[-0.03em] text-snow">{total}</span>
        <span className="text-xs text-[var(--viz-ink-2)]">нийт идэвхтэй захиалга</span>
      </p>
      <div
        className="flex h-7 gap-0.5"
        role="img"
        aria-label={stages.map((s) => `${s.label}: ${s.count} (${Math.round((s.count / total) * 100)}%)`).join(", ")}
      >
        {stages.map((s, i) => {
          const share = s.count / total;
          if (s.count === 0) return null;
          return (
            <div
              key={s.key}
              className="viz-grow-x relative flex items-center overflow-visible rounded-[4px] px-2 text-[11px] font-semibold transition-opacity"
              style={
                {
                  flexGrow: s.count,
                  flexBasis: 0,
                  background: FILL[i],
                  color: INK[i],
                  opacity: active === null || active === i ? 1 : 0.45,
                  "--d": `${i * 120}ms`,
                } as React.CSSProperties
              }
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
            >
              {share >= 0.12 && <span aria-hidden>{Math.round(share * 100)}%</span>}
            </div>
          );
        })}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        {stages.map((s, i) => (
          <li
            key={s.key}
            className="flex items-center gap-2 text-[var(--viz-ink-2)]"
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
          >
            <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: FILL[i] }} />
            <span className="text-cloud">{s.label}</span>
            <span className="ml-auto tabular-nums text-snow">{s.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
