"use client";

import { useState } from "react";

import { formatMNT } from "@/lib/format";

/** Шилдэг бараа — ширхэгээр эрэмбэлсэн хэвтээ багана (нэг цуврал → нэг өнгө). */
export function ProductBars({ rows }: { rows: { name: string; units: number; revenue: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.units));
  const [active, setActive] = useState<number | null>(null);

  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li
          key={r.name}
          className="relative"
          onPointerEnter={() => setActive(i)}
          onPointerLeave={() => setActive(null)}
        >
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-cloud">{r.name}</span>
            <span className="shrink-0 text-[var(--viz-ink-2)]">{active === i ? formatMNT(r.revenue) : ""}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-3 flex-1">
              <div
                className="viz-grow-x h-full rounded-r-[4px] transition-[filter]"
                style={
                  {
                    width: `${(r.units / max) * 100}%`,
                    background: "var(--viz-series)",
                    filter: active === i ? "brightness(1.2)" : undefined,
                    "--d": `${i * 90}ms`,
                  } as React.CSSProperties
                }
              />
            </div>
            <span className="w-12 shrink-0 text-right text-sm font-semibold text-snow tabular-nums">{r.units}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
