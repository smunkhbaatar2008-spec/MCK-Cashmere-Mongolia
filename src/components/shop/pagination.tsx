import Link from "next/link";

import { filtersToQuery, type Filters } from "@/lib/catalog/query";
import { cn } from "@/lib/utils";

/** Хуудаслалт: ← 1 2 3 → */
export function Pagination({
  base,
  filters,
  page,
  pageCount,
}: {
  base: string;
  filters: Filters;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;
  const href = (p: number) => base + filtersToQuery({ ...filters, page: p });
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  const cell = "flex size-11 items-center justify-center border text-sm tabular-nums";
  return (
    <nav aria-label="Хуудаслалт" className="mt-16 flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cn(cell, "border-border text-cloud hover:text-snow")} aria-label="Өмнөх хуудас">
          ←
        </Link>
      ) : (
        <span className={cn(cell, "border-border/40 text-cloud/30")} aria-hidden>
          ←
        </span>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={href(p)}
          aria-current={p === page ? "page" : undefined}
          className={cn(cell, p === page ? "border-ember bg-ember font-semibold text-night" : "border-border text-cloud hover:text-snow")}
        >
          {p}
        </Link>
      ))}
      {page < pageCount ? (
        <Link href={href(page + 1)} className={cn(cell, "border-border text-cloud hover:text-snow")} aria-label="Дараагийн хуудас">
          →
        </Link>
      ) : (
        <span className={cn(cell, "border-border/40 text-cloud/30")} aria-hidden>
          →
        </span>
      )}
    </nav>
  );
}
