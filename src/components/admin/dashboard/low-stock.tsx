import type { DashboardData } from "@/lib/admin/dashboard-types";

/** Дуусаж буй бараа — төлөвийн өнгө үргэлж тэмдэг + бичигтэй хамт. */
export function LowStock({ items }: { items: DashboardData["lowStock"] }) {
  if (items.length === 0) {
    return <p className="text-sm text-[var(--viz-ink-2)]">Бүх бараа хангалттай үлдэгдэлтэй.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map((it) => {
        const out = it.left === 0;
        return (
          <li key={it.name + it.variant} className="flex items-center gap-3 text-sm">
            <span
              className={`inline-flex w-[5.5rem] shrink-0 items-center gap-1.5 text-xs font-semibold ${out ? "text-[var(--viz-critical)]" : "text-[var(--viz-warning)]"}`}
            >
              <span aria-hidden>{out ? "■" : "▲"}</span>
              {out ? "Дууссан" : "Бага"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-cloud">{it.name}</p>
              <p className="text-xs text-[var(--viz-ink-2)]">{it.variant}</p>
            </div>
            <span className="shrink-0 text-snow tabular-nums">
              {it.left}
              <span className="text-[var(--viz-ink-2)]">/{it.threshold}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
