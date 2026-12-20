import { cookies } from "next/headers";

import { getCatalog } from "@/lib/catalog/source";
import { MAX_RECENT, parseSlugs, RECENT_COOKIE } from "@/lib/prefs/slugs";

import { ProductCard } from "./product-card";
import { RememberViewed } from "./remember-viewed";

/** Сүүлд үзсэн бараа (энэ барааг оруулахгүй). Cookie уншдаг тул Suspense дотор байна. */
export async function RecentlyViewed({ current }: { current: string }) {
  const slugs = parseSlugs(
    (await cookies()).get(RECENT_COOKIE)?.value,
    MAX_RECENT,
  );
  const { products, isSample } = await getCatalog();
  const items = slugs
    .filter((s) => s !== current)
    .flatMap((s) => products.find((p) => p.slug === s) ?? [])
    .slice(0, 4);

  return (
    <>
      <RememberViewed slug={current} />
      {items.length > 0 && (
        <section
          aria-labelledby="recent-title"
          className="px-5 pb-24 md:px-12 md:pb-36"
        >
          <div className="mx-auto max-w-7xl border-t border-border pt-14">
            <h2
              id="recent-title"
              className="mb-8 font-heading text-2xl font-semibold text-snow"
            >
              Сүүлд үзсэн
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
              {items.map((p) => (
                <li key={p.slug}>
                  <ProductCard
                    product={p}
                    isSample={isSample}
                    morph={false}
                    sizes="(min-width: 768px) 25vw, 50vw"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
