import Link from "next/link";

import type { Filters, QueryResult } from "@/lib/catalog/query";
import { cn } from "@/lib/utils";

import { toggleHref, withHref } from "./hrefs";

type FilterPanelProps = {
  base: string;
  filters: Filters;
  facets: QueryResult["facets"];
  /** Нэг хуудсанд 2 удаа (desktop, утас) харагдах тул id давхцахаас сэргийлнэ */
  idPrefix?: string;
};

/**
 * Шүүлтүүр — бүгд энгийн холбоос, маягт тул JavaScript-гүйгээр ч ажиллана.
 * Desktop-д зүүн талд, утсан дээр доороос гарах цонхонд (MobileFilters) харагдана.
 */
export function FilterPanel({ base, filters, facets, idPrefix = "f" }: FilterPanelProps) {
  return (
    <div className="space-y-9">
      {/* Хайлт — GET маягт, бусад шүүлтүүрийг нууц талбараар хадгална */}
      <form action={base} method="get" role="search">
        <label htmlFor={`${idPrefix}-q`} className="mb-3 block text-eyebrow text-cloud/60 uppercase">
          Хайх
        </label>
        <div className="flex">
          <input
            id={`${idPrefix}-q`}
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Цамц, ороолт…"
            maxLength={80}
            className="h-12 min-w-0 flex-1 border border-r-0 border-input bg-card px-4 text-base text-snow placeholder:text-cloud/40 focus:border-ember focus:outline-none"
          />
          {filters.color.map((c) => (
            <input key={c} type="hidden" name="color" value={c} />
          ))}
          {filters.size.map((s) => (
            <input key={s} type="hidden" name="size" value={s} />
          ))}
          {filters.stock && <input type="hidden" name="stock" value="1" />}
          {filters.sort !== "new" && <input type="hidden" name="sort" value={filters.sort} />}
          <button
            type="submit"
            className="h-12 border border-ember bg-ember px-4 text-sm font-semibold text-night hover:bg-ember-strong"
          >
            Хайх
          </button>
        </div>
      </form>

      {facets.colors.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-eyebrow text-cloud/60 uppercase">Өнгө</legend>
          <ul className="flex flex-wrap gap-2">
            {facets.colors.map((c) => (
              <li key={c.name}>
                <Link
                  href={toggleHref(base, filters, "color", c.name)}
                  aria-pressed={c.active}
                  scroll={false}
                  className={cn(
                    "flex h-10 items-center gap-2 border pr-3 pl-2 text-sm transition-colors",
                    c.active ? "border-snow text-snow" : "border-border text-cloud hover:border-cloud/50",
                  )}
                >
                  <span
                    aria-hidden
                    className="size-5 rounded-full border border-cloud/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                  <span className="text-xs text-cloud/50 tabular-nums">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {facets.sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-eyebrow text-cloud/60 uppercase">Хэмжээ</legend>
          <ul className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <li key={s.size}>
                <Link
                  href={toggleHref(base, filters, "size", s.size)}
                  aria-pressed={s.active}
                  scroll={false}
                  className={cn(
                    "flex h-10 min-w-12 items-center justify-center border px-3 text-sm transition-colors",
                    s.active ? "border-snow bg-snow font-semibold text-night" : "border-border text-cloud hover:border-cloud/50",
                  )}
                >
                  {s.size}
                </Link>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <div>
        <Link
          href={withHref(base, filters, { stock: filters.stock ? undefined : "1" })}
          aria-pressed={Boolean(filters.stock)}
          scroll={false}
          className="flex min-h-11 items-center gap-3 text-sm text-cloud hover:text-snow"
        >
          <span
            aria-hidden
            className={cn(
              "flex size-5 items-center justify-center border",
              filters.stock ? "border-ember bg-ember text-night" : "border-cloud/40",
            )}
          >
            {filters.stock ? "✓" : ""}
          </span>
          Зөвхөн байгаа бараа
          <span className="text-xs text-cloud/50 tabular-nums">{facets.inStock}</span>
        </Link>
      </div>
    </div>
  );
}
