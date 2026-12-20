"use client";

import { useState } from "react";

const DAYS = ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"];
const DAY_FULL = ["Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба", "Ням"];

/**
 * Долоо хоногийн өдөр × цаг: хэзээ хамгийн их захиалга ирдэг вэ.
 * Дараалсан (sequential) нэг өнгө — бага нь гадаргууд ойр, их нь тод улбар.
 */
export function HourHeatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  const [active, setActive] = useState<{ d: number; h: number } | null>(null);

  // Хамгийн их захиалгатай нүд
  let peak = { d: 0, h: 0, v: -1 };
  grid.forEach((row, d) => row.forEach((v, h) => v > peak.v && (peak = { d, h, v })));

  const info = active ?? peak;
  const infoValue = grid[info.d][info.h];

  return (
    <div>
      <p className="mb-4 min-h-10 text-xs text-[var(--viz-ink-2)]" aria-live="polite">
        <span className="block text-base font-semibold text-snow">{infoValue} захиалга</span>
        {DAY_FULL[info.d]}, {String(info.h).padStart(2, "0")}:00–{String(info.h + 1).padStart(2, "0")}:00
        {!active && " · оргил цаг"}
      </p>
      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[300px] grid-cols-[1.5rem_repeat(24,minmax(0,1fr))] gap-px md:grid-cols-[2rem_repeat(24,minmax(0,1fr))] md:gap-[2px]" onPointerLeave={() => setActive(null)}>
          {grid.map((row, d) => (
            <div key={d} className="contents">
              <span className="self-center text-[11px] text-[var(--viz-ink-2)]">{DAYS[d]}</span>
              {row.map((v, h) => {
                const t = v / max;
                const isPeak = d === peak.d && h === peak.h;
                return (
                  <button
                    key={h}
                    type="button"
                    aria-label={`${DAY_FULL[d]} ${h}:00 — ${v} захиалга`}
                    className="viz-fade aspect-square rounded-[1px] md:rounded-[2px] outline-offset-1 focus-visible:outline-2 focus-visible:outline-snow"
                    style={
                      {
                        background: t === 0 ? "var(--viz-grid)" : `rgb(232 105 58 / ${(0.12 + t * 0.88).toFixed(3)})`,
                        boxShadow: isPeak ? "0 0 12px rgb(232 105 58 / 0.7)" : undefined,
                        "--d": `${(d * 24 + h) * 4}ms`,
                      } as React.CSSProperties
                    }
                    onPointerEnter={() => setActive({ d, h })}
                    onFocus={() => setActive({ d, h })}
                    onBlur={() => setActive(null)}
                  />
                );
              })}
            </div>
          ))}
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="text-center text-[10px] text-[var(--viz-ink-2)] tabular-nums">
              {h % 6 === 0 ? String(h).padStart(2, "0") : ""}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--viz-ink-2)]" aria-hidden>
        <span>Бага</span>
        <span className="h-2 w-24 rounded-[2px] bg-gradient-to-r from-[rgb(232_105_58/0.12)] to-[rgb(232_105_58/1)]" />
        <span>Их ({max})</span>
      </div>
    </div>
  );
}
