import Link from "next/link";

import type { Filters } from "@/lib/catalog/query";

import { toggleHref, withHref } from "./hrefs";

/** Идэвхтэй шүүлтүүрүүд — нэг бүрийг × дарж хасна */
export function ActiveFilters({ base, filters }: { base: string; filters: Filters }) {
  const chips = [
    ...(filters.q ? [{ label: `"${filters.q}"`, href: withHref(base, filters, { q: "" }) }] : []),
    ...filters.color.map((c) => ({ label: c, href: toggleHref(base, filters, "color", c) })),
    ...filters.size.map((s) => ({ label: s, href: toggleHref(base, filters, "size", s) })),
    ...(filters.stock ? [{ label: "Байгаа бараа", href: withHref(base, filters, { stock: undefined }) }] : []),
  ];
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <Link
          key={c.label}
          href={c.href}
          scroll={false}
          className="flex h-9 items-center gap-2 bg-secondary px-3 text-sm text-snow hover:bg-night-3"
          aria-label={`${c.label} шүүлтүүрийг хасах`}
        >
          {c.label}
          <span aria-hidden className="text-cloud/60">
            ×
          </span>
        </Link>
      ))}
      <Link href={base} scroll={false} className="ml-1 text-sm text-cloud/70 underline underline-offset-4 hover:text-snow">
        Бүгдийг арилгах
      </Link>
    </div>
  );
}
