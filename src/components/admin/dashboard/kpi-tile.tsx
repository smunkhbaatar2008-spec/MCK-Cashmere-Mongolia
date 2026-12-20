"use client";

import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

import { useCountUp } from "./hooks";
import { Sparkline } from "./sparkline";

type KpiTileProps = {
  label: string;
  value: number;
  format: (n: number) => string;
  /** Өмнөх ижил хугацаатай харьцуулсан өөрчлөлт (0.12 = +12%) */
  delta?: number;
  deltaLabel?: string;
  /** Өсөлт сайн уу (захиалга) эсвэл муу уу (буцаалт) */
  upIsGood?: boolean;
  trend?: number[];
  hero?: boolean;
  note?: string;
  /** Тоо урт бол товчилсон хэлбэр (жишээ нь 253.1 сая ₮); бүтэн утга доор нь харагдана */
  compact?: (n: number) => string;
};

/** Тоон хавтан: тоо 0-ээс "гүйж" гарна, доор нь өөрчлөлт, баруун талд 12 цэгийн чиг. */
export function KpiTile({ label, value, format, delta, deltaLabel, upIsGood = true, trend, hero, note, compact }: KpiTileProps) {
  const shown = useCountUp(value, hero ? 1800 : 1300);
  const good = delta === undefined ? null : delta === 0 ? null : delta > 0 === upIsGood;

  return (
    <div className={cn("hud-card flex min-w-0 flex-col justify-between gap-4 p-5 md:p-6", hero && "md:row-span-2")}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-semibold tracking-[0.14em] text-[var(--viz-ink-2)] uppercase">{label}</p>
        {trend && !hero && <Sparkline values={trend} />}
      </div>

      <div>
        <p
          className={cn(
            "font-sans font-semibold tracking-[-0.03em] text-snow",
            hero ? "text-[clamp(2.75rem,6vw,4.5rem)] leading-none" : "text-[2rem] leading-none",
          )}
          aria-label={format(value)}
        >
          <span aria-hidden>{(compact ?? format)(shown)}</span>
        </p>
        {compact && <p className="mt-2 text-sm text-cloud tabular-nums">{format(value)}</p>}
        {delta !== undefined && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-[var(--viz-ink-2)]">
            <span
              className={cn(
                "inline-flex items-center gap-1 font-semibold",
                good === true && "text-[var(--viz-good)]",
                good === false && "text-[var(--viz-critical)]",
                good === null && "text-cloud",
              )}
            >
              <span aria-hidden>{delta > 0 ? "▲" : delta < 0 ? "▼" : "■"}</span>
              {formatPercent(delta)}
            </span>
            {deltaLabel}
          </p>
        )}
        {note && <p className="mt-3 text-xs text-[var(--viz-ink-2)]">{note}</p>}
      </div>

      {hero && trend && (
        <div className="mt-2">
          <Sparkline values={trend} width={280} height={56} />
        </div>
      )}
    </div>
  );
}
