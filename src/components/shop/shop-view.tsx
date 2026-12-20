import { notFound } from "next/navigation";

import { ProductCard } from "@/components/product/product-card";
import { parseFilters, queryProducts } from "@/lib/catalog/query";
import { getCatalog } from "@/lib/catalog/source";

import { ActiveFilters } from "./active-filters";
import { CategoryNav } from "./category-nav";
import { FilterPanel } from "./filter-panel";
import { MobileFilters } from "./mobile-filters";
import { Pagination } from "./pagination";
import { SampleCatalogNotice } from "./sample-notice";
import { SortLinks } from "./sort-links";

type ShopViewProps = {
  /** null = бүх бараа */
  categorySlug: string | null;
  searchParams: Record<string, string | string[] | undefined>;
};

/** Дэлгүүрийн үндсэн хэсэг: гарчиг, ангилал, шүүлтүүр, барааны тор, хуудаслалт. */
export async function ShopView({ categorySlug, searchParams }: ShopViewProps) {
  const catalog = await getCatalog();
  const category = categorySlug ? catalog.categories.find((c) => c.slug === categorySlug) : null;
  if (categorySlug && !category) notFound();

  const filters = parseFilters(searchParams);
  const scoped = category ? catalog.products.filter((p) => p.category.slug === category.slug) : catalog.products;
  const result = queryProducts(scoped, filters);
  const base = category ? `/shop/${category.slug}` : "/shop";
  const activeCount = filters.color.length + filters.size.length + (filters.stock ? 1 : 0) + (filters.q ? 1 : 0);

  return (
    <>
      <header className="px-5 pt-32 pb-10 md:px-12 md:pt-44 md:pb-14">
        <div className="mx-auto max-w-7xl">
          <p className="mb-6 text-eyebrow text-ember uppercase">{category ? "Ангилал" : "Дэлгүүр"}</p>
          <h1 className="font-heading font-sharp text-display-xl font-bold text-snow">
            {category ? `${category.name}.` : "Бүх бараа."}
          </h1>
          {category?.description && <p className="mt-6 max-w-xl text-cloud/80">{category.description}</p>}
          <div className="mt-10">
            <CategoryNav categories={catalog.categories} active={category?.slug ?? null} total={catalog.products.length} />
          </div>
        </div>
      </header>

      <div className="px-5 pb-28 md:px-12 md:pb-40">
        <div className="mx-auto max-w-7xl">
          {catalog.isSample && <SampleCatalogNotice />}

          <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:gap-12">
            <aside className="hidden lg:block" aria-label="Шүүлтүүр">
              <div className="sticky top-28">
                <FilterPanel base={base} filters={filters} facets={result.facets} idPrefix="desk" />
              </div>
            </aside>

            <section aria-labelledby="results-heading">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
                <h2 id="results-heading" className="text-sm text-cloud/70" aria-live="polite">
                  <span className="font-semibold text-snow tabular-nums">{result.total}</span> бараа
                </h2>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <MobileFilters activeCount={activeCount}>
                    <FilterPanel base={base} filters={filters} facets={result.facets} idPrefix="mob" />
                  </MobileFilters>
                  <SortLinks base={base} filters={filters} />
                </div>
              </div>

              <div className="mb-8 empty:hidden">
                <ActiveFilters base={base} filters={filters} />
              </div>

              {result.items.length > 0 ? (
                <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 md:gap-y-16">
                  {result.items.map((p, i) => (
                    <li key={p.slug}>
                      <ProductCard product={p} isSample={catalog.isSample} priority={i < 2} />
                    </li>
                  ))}
                </ul>
              ) : (
                <NoResults base={base} hasFilters={activeCount > 0} />
              )}

              <Pagination base={base} filters={filters} page={result.page} pageCount={result.pageCount} />
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

function NoResults({ base, hasFilters }: { base: string; hasFilters: boolean }) {
  return (
    <div className="border border-dashed border-border px-6 py-20 text-center">
      <p className="font-heading font-sharp text-display-md font-semibold text-snow">Бараа олдсонгүй.</p>
      <p className="mx-auto mt-4 max-w-sm text-cloud/70">
        {hasFilters ? "Шүүлтүүрээ багасгаад дахин оролдоно уу." : "Энэ ангилалд одоогоор бараа алга."}
      </p>
      {hasFilters && (
        <a href={base} className="mt-8 inline-flex h-12 items-center border border-ember px-6 text-sm font-semibold text-snow hover:bg-ember hover:text-night">
          Шүүлтүүр арилгах
        </a>
      )}
    </div>
  );
}

/** Ачаалж байх үеийн ноорог — бодит хуудастай ижил хэмжээтэй тул үсрэлтгүй */
export function ShopSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Бараа ачаалж байна…</span>
      <div className="px-5 pt-32 pb-10 md:px-12 md:pt-44 md:pb-14">
        <div className="mx-auto max-w-7xl">
          <div className="h-3 w-24 bg-night-3" />
          <div className="mt-6 h-16 w-2/3 max-w-md animate-pulse bg-night-2" />
          <div className="mt-10 flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 w-24 bg-night-2" />
            ))}
          </div>
        </div>
      </div>
      <div className="px-5 md:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:ml-auto lg:max-w-[calc(80rem-17rem-3rem)]">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <div className="aspect-[3/4] animate-pulse bg-night-2" />
              <div className="mt-4 h-4 w-2/3 bg-night-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
