"use client";

import { useState } from "react";

import { compactNumber, formatMNT, longDate, shortDate } from "@/lib/format";

import { useWidth } from "./hooks";

type Point = { date: string; value: number; orders: number };

const HEIGHT = 260;
const M = { top: 28, right: 16, bottom: 28, left: 52 };

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

/**
 * Өдрийн борлуулалт: нэг цуврал (улбар 2px шугам + 10% будалт), нэг тэнхлэг.
 * Crosshair + tooltip (хулгана, хуруу, гарын сум), дундажийн лавлах шугам,
 * эцсийн утгын шууд шошго. Анх гарахдаа шугам "зурагдаж", скан шугам гүйнэ.
 */
export function RevenueChart({ points, animKey }: { points: Point[]; animKey: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const innerW = Math.max(0, width - M.left - M.right);
  const innerH = HEIGHT - M.top - M.bottom;
  const max = niceMax(Math.max(...points.map((p) => p.value)) * 1.08);
  const avg = points.reduce((s, p) => s + p.value, 0) / points.length;
  const x = (i: number) => M.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => M.top + (1 - v / max) * innerH;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
  const area = `${line}L${x(points.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const xTickEvery = Math.ceil(points.length / (width < 500 ? 4 : 7));
  const last = points.length - 1;

  function indexFromClientX(clientX: number, rect: DOMRect) {
    const rel = clientX - rect.left - M.left;
    return Math.max(0, Math.min(last, Math.round((rel / innerW) * last)));
  }

  const shown = active ?? null;
  const tooltipLeft = shown === null ? 0 : Math.min(Math.max(x(shown), 90), width - 90);

  return (
    <div
      ref={ref}
      className="relative outline-none"
      tabIndex={0}
      role="group"
      aria-label={`Өдрийн борлуулалтын график, ${points.length} хоног. Сумаар өдөр сонгоно.`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? last) - 1));
        if (e.key === "ArrowRight") setActive((a) => Math.min(last, (a ?? last) + 1));
        if (e.key === "Escape") setActive(null);
      }}
      onFocus={() => setActive((a) => a ?? last)}
      onBlur={() => setActive(null)}
    >
      {width > 0 && (
        <svg width={width} height={HEIGHT} className="block select-none">
          <defs>
            <linearGradient id="scan" x1="0" x2="1">
              <stop offset="0" stopColor="#e8693a" stopOpacity="0" />
              <stop offset="1" stopColor="#e8693a" stopOpacity="0.35" />
            </linearGradient>
          </defs>

          {/* Тор ба y тэнхлэг */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--viz-axis)" : "var(--viz-grid)"} strokeWidth={1} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-[var(--viz-ink-2)] text-[11px] tabular-nums">
                {t === 0 ? "0" : compactNumber(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            (i % xTickEvery === 0 && last - i >= xTickEvery) || i === last ? (
              <text key={p.date} x={x(i)} y={HEIGHT - 8} textAnchor={i === last ? "end" : "middle"} className="fill-[var(--viz-ink-2)] text-[11px] tabular-nums">
                {shortDate(p.date)}
              </text>
            ) : null,
          )}

          <g key={animKey}>
            <path d={area} fill="var(--viz-series)" fillOpacity={0.1} className="viz-fade" style={{ "--d": "500ms" } as React.CSSProperties} />

            {/* Дундаж — лавлах шугам */}
            <line x1={M.left} x2={width - M.right} y1={y(avg)} y2={y(avg)} stroke="var(--viz-ink-2)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={M.left + 6} y={y(avg) - 7} stroke="var(--viz-surface)" strokeWidth={4} paintOrder="stroke" className="fill-[var(--viz-ink-2)] text-[11px]">
              Дундаж {compactNumber(avg)}
            </text>

            <path d={line} pathLength={1} fill="none" stroke="var(--viz-series)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="viz-line viz-draw" />

            <circle cx={x(last)} cy={y(points[last].value)} r={4} fill="var(--viz-series)" stroke="var(--viz-surface)" strokeWidth={2} className="viz-fade" style={{ "--d": "1400ms" } as React.CSSProperties} />

            {/* Скан шугам — нэг удаа гүйнэ */}
            <rect
              x={M.left - 40}
              y={M.top}
              width={40}
              height={innerH}
              fill="url(#scan)"
              className="viz-scan pointer-events-none"
              style={{ "--scan-distance": `${innerW}px` } as React.CSSProperties}
              aria-hidden
            />
          </g>

          {/* Эцсийн утгын шууд шошго */}
          {shown === null && (
            <text x={x(last) - 8} y={y(points[last].value) - 12} textAnchor="end" stroke="var(--viz-surface)" strokeWidth={4} paintOrder="stroke" className="fill-[var(--viz-ink)] text-xs font-semibold">
              {compactNumber(points[last].value)}
            </text>
          )}

          {/* Crosshair */}
          {shown !== null && (
            <g aria-hidden>
              <line x1={x(shown)} x2={x(shown)} y1={M.top} y2={y(0)} stroke="var(--viz-ink-2)" strokeWidth={1} />
              <circle cx={x(shown)} cy={y(points[shown].value)} r={5} fill="var(--viz-series)" stroke="var(--viz-surface)" strokeWidth={2} />
            </g>
          )}

          {/* Хулгана/хуруу барих талбай — шугамаас том */}
          <rect
            x={M.left}
            y={M.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            style={{ touchAction: "pan-y" }}
            onPointerMove={(e) => setActive(indexFromClientX(e.clientX, e.currentTarget.ownerSVGElement!.getBoundingClientRect()))}
            onPointerDown={(e) => setActive(indexFromClientX(e.clientX, e.currentTarget.ownerSVGElement!.getBoundingClientRect()))}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
      )}
      {width === 0 && <div style={{ height: HEIGHT }} />}

      {shown !== null && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 border border-border bg-night/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
          style={{ left: tooltipLeft }}
        >
          <p className="text-base font-semibold text-snow">{formatMNT(points[shown].value)}</p>
          <p className="mt-0.5 flex items-center gap-2 text-[var(--viz-ink-2)]">
            <span className="inline-block h-0.5 w-3 bg-[var(--viz-series)]" aria-hidden />
            {longDate(points[shown].date)} · {points[shown].orders} захиалга
          </p>
        </div>
      )}
    </div>
  );
}
