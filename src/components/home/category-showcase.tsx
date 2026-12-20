import Link from "next/link";

import { ProductCard } from "@/components/product/product-card";
import { ResponsiveImage } from "@/components/responsive-image";
import { SampleTag } from "@/components/sample-tag";
import { getCatalog } from "@/lib/catalog/source";
import { cn } from "@/lib/utils";

/** Нүүрний ангиллын хэсэг: ангилал бүр зурагтай хавтан (эхнийх нь том). */
export async function CategoryShowcase() {
  const { categories, products, isSample } = await getCatalog();
  if (categories.length === 0) return null;

  // 1 том + 8 жижиг = desktop-д 4×3 бүтэн тор. 9-өөс олон бол үлдсэн нь доор холбоос хэлбэрээр
  const tiles = categories.slice(0, 9).map((c) => ({
    ...c,
    image: products.find((p) => p.category.slug === c.slug)?.images[0],
  }));

  return (
    <section
      className="px-5 py-24 md:px-12 md:py-36"
      aria-labelledby="categories-title"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <h2
            id="categories-title"
            className="reveal font-heading font-sharp text-display-lg font-bold text-snow"
          >
            Ангилал
            {isSample && <SampleTag className="ml-4 text-ember" />}
          </h2>
          <Link
            href="/shop"
            className="reveal text-sm font-semibold text-ember hover:text-snow"
          >
            Бүх бараа <span aria-hidden>→</span>
          </Link>
        </div>

        {/* Тор: эхнийх нь том (2×2), бусад нь жижиг; эгнээ бүр ижил өндөртэй */}
        <ul className="grid grid-cols-2 gap-3 md:auto-rows-[300px] md:grid-cols-4 md:gap-4 xl:auto-rows-[340px]">
          {tiles.map((c, i) => {
            const big = i === 0;
            return (
              <li
                key={c.slug}
                className={cn(
                  "reveal reveal-media",
                  big && "col-span-2 md:row-span-2",
                )}
              >
                <Link
                  href={`/shop/${c.slug}`}
                  className="theme-dark group relative block h-full overflow-hidden bg-night-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  <div
                    className={cn(
                      "relative md:aspect-auto md:h-full",
                      big ? "aspect-[4/3]" : "aspect-[3/4]",
                    )}
                  >
                    {c.image && (
                      <ResponsiveImage
                        image={c.image}
                        alt=""
                        sizes={
                          big
                            ? "(min-width: 768px) 50vw, 100vw"
                            : "(min-width: 768px) 25vw, 50vw"
                        }
                        className="absolute inset-0 transition duration-1000 ease-out-soft group-hover:scale-105"
                      />
                    )}
                    <div
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/10 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 md:p-6">
                      <div>
                        <p
                          className={cn(
                            "font-heading font-sharp font-bold text-snow",
                            big ? "text-display-md" : "text-xl md:text-2xl",
                          )}
                        >
                          {c.name}
                        </p>
                        <p className="mt-1 text-xs text-cloud/70 tabular-nums">
                          {c.productCount} бараа
                        </p>
                      </div>
                      <span
                        aria-hidden
                        className={cn(
                          "size-10 shrink-0 items-center justify-center border border-snow/40 text-snow transition-colors group-hover:border-ember group-hover:bg-ember group-hover:text-night",
                          // Утсан дээр жижиг хавтанд нэр багтахын тулд сумыг нууна
                          big ? "flex" : "hidden md:flex",
                        )}
                      >
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        {categories.length > tiles.length && (
          <nav
            aria-label="Бусад ангилал"
            className="reveal mt-6 flex flex-wrap items-center gap-2"
          >
            <span className="mr-2 text-eyebrow text-cloud/60 uppercase">
              Бусад
            </span>
            {categories.slice(tiles.length).map((c) => (
              <Link
                key={c.slug}
                href={`/shop/${c.slug}`}
                className="flex h-11 items-center gap-2 border border-border px-4 text-sm text-cloud transition-colors hover:border-ember hover:text-snow"
              >
                {c.name}
                <span className="text-xs text-cloud/50 tabular-nums">
                  {c.productCount}
                </span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}

/** Нүүрний "Шинэ ирсэн" — хамгийн сүүлд нэмэгдсэн 4 бараа. */
export async function NewArrivals() {
  const { products, isSample } = await getCatalog();
  const latest = [...products]
    .sort(
      (a, b) =>
        Number(b.isNew) - Number(a.isNew) ||
        b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, 4);
  if (latest.length === 0) return null;

  return (
    <section
      className="px-5 pb-24 md:px-12 md:pb-36"
      aria-labelledby="new-arrivals"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex items-baseline justify-between gap-6">
          <h2
            id="new-arrivals"
            className="reveal font-heading font-sharp text-display-md font-semibold text-snow"
          >
            Шинэ ирсэн
          </h2>
          <Link
            href="/shop"
            className="reveal text-sm font-semibold text-ember hover:text-snow"
          >
            Бүгд <span aria-hidden>→</span>
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-12 md:grid-cols-4 md:gap-x-5">
          {latest.map((p, i) => (
            <li
              key={p.slug}
              className={cn(
                "reveal reveal-media",
                i % 2 === 1 && "mt-10 md:mt-16",
              )}
            >
              <ProductCard
                product={p}
                isSample={isSample}
                sizes="(min-width: 768px) 25vw, 50vw"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
