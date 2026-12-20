"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 1000);
  return () => window.clearInterval(id);
}

const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ulaanbaatar",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** Улаанбаатарын цаг — зөвхөн хөтөчид (серверт "--:--:--"), hydration зөрөхгүй. */
function Clock() {
  const time = useSyncExternalStore(subscribe, () => fmt.format(Date.now()), () => "--:--:--");
  return (
    <span className="font-mono text-sm text-snow tabular-nums" suppressHydrationWarning>
      {time}
    </span>
  );
}

type System = { label: string; ok: boolean; detail: string };

/** Самбарын дээд мөр: цаг, системийн төлөвүүд (тэмдэг + бичигтэй, зөвхөн өнгөөр биш). */
export function CommandBar({ systems }: { systems: System[] }) {
  return (
    <div className="hud-card flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 text-xs">
      <span className="flex items-center gap-2">
        <span className="text-[var(--viz-ink-2)]">УБ</span>
        <Clock />
      </span>
      <span aria-hidden className="hidden h-4 w-px bg-border sm:block" />
      <ul className="flex flex-wrap gap-x-5 gap-y-2">
        {systems.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={s.ok ? "text-[var(--viz-good)]" : "text-[var(--viz-warning)]"}
            >
              {s.ok ? "●" : "▲"}
            </span>
            <span className="text-cloud">{s.label}</span>
            <span className="text-[var(--viz-ink-2)]">{s.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
