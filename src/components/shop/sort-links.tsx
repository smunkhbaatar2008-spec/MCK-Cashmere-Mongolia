import Link from "next/link";

import { SORTS, type Filters } from "@/lib/catalog/query";
import { cn } from "@/lib/utils";

import { withHref } from "./hrefs";

/** Эрэмбэлэлт — сегментлэсэн холбоосууд (JavaScript-гүй ажиллана) */
export function SortLinks({ base, filters }: { base: string; filters: Filters }) {
  return (
    <nav aria-label="Эрэмбэлэх" className="flex border border-border">
      {SORTS.map((s) => {
        const active = filters.sort === s.value;
        return (
          <Link
            key={s.value}
            href={withHref(base, filters, { sort: s.value })}
            aria-current={active ? "true" : undefined}
            scroll={false}
            className={cn(
              "flex h-11 items-center px-2.5 text-sm whitespace-nowrap transition-colors sm:px-3 md:px-4",
              active ? "bg-secondary font-semibold text-snow" : "text-cloud/70 hover:text-snow",
            )}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
