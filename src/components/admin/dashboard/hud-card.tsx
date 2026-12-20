import { cn } from "@/lib/utils";

type HudCardProps = {
  title: string;
  subtitle?: React.ReactNode;
  /** Хүснэгт хувилбар — график бүр заавал (тоог hover-гүйгээр унших боломж). */
  table?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** "Удирдлагын төв" маягийн карт: улбар булангийн хүрээ, гарчиг, хүснэгт хувилбар. */
export function HudCard({ title, subtitle, table, className, children }: HudCardProps) {
  return (
    <section className={cn("hud-card min-w-0 p-5 md:p-6", className)}>
      <header className="mb-5">
        <h2 className="text-[13px] font-semibold tracking-[0.14em] text-snow uppercase">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-[var(--viz-ink-2)]">{subtitle}</p>}
      </header>
      {children}
      {table && (
        <details className="group mt-5 border-t border-border pt-3 text-xs">
          <summary className="cursor-pointer list-none text-[var(--viz-ink-2)] hover:text-snow [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Хүснэгтээр харах ↓</span>
            <span className="hidden group-open:inline">Хүснэгтийг хаах ↑</span>
          </summary>
          <div className="mt-3 max-h-72 overflow-auto">{table}</div>
        </details>
      )}
    </section>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full border-collapse text-left tabular-nums">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} className="sticky top-0 bg-[var(--viz-surface)] py-1.5 pr-3 font-medium text-[var(--viz-ink-2)]">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-border/60">
            {r.map((cell, j) => (
              <td key={j} className="py-1.5 pr-3 text-cloud">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
