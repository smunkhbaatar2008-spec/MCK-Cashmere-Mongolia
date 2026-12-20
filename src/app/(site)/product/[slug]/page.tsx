import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductCard } from "@/components/product/product-card";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductOptions } from "@/components/product/product-options";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { SaveButton } from "@/components/product/save-button";
import { SampleTag } from "@/components/sample-tag";
import { getCatalog, getProduct } from "@/lib/catalog/source";
import { productColors, productSizes, totalStock } from "@/lib/catalog/types";
import { formatMNT } from "@/lib/format";

/** Бүх барааг build үед бэлдэнэ → хуудас шууд нээгдэж, зургийн шилжилт тасрахгүй. Шинэ бараа анхны хандалтаар үүснэ. */
export async function generateStaticParams() {
  const { products } = await getCatalog();
  // Cache Components хоосон жагсаалт зөвшөөрдөггүй — бараагүй үед 404 өгөх орлуулагч
  return products.length > 0
    ? products.map((p) => ({ slug: p.slug }))
    : [{ slug: "baraa-alga" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = await getProduct(decodeURIComponent(slug));
  if (!found) return { title: "Бараа олдсонгүй" };
  const { product } = found;
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: { images: product.images[0] ? [product.images[0].src.lg] : [] },
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({
  params,
}: Pick<PageProps<"/product/[slug]">, "params">) {
  const { slug } = await params;
  const found = await getProduct(decodeURIComponent(slug));
  if (!found) notFound();
  const { product, isSample } = found;

  const catalog = await getCatalog();
  const related = catalog.products
    .filter(
      (p) =>
        p.category.slug === product.category.slug && p.slug !== product.slug,
    )
    .slice(0, 4);

  const details = [
    { title: "Тайлбар", body: product.description },
    { title: "Найрлага", body: product.composition },
    { title: "Арчилгаа", body: product.care },
  ].filter((d): d is { title: string; body: string } => Boolean(d.body));

  // Хайлтын системд зориулсан бүтэцтэй өгөгдөл. ЖИШЭЭ үнийг бодит мэт тараахгүй тул зөвхөн бодит каталогт.
  const jsonLd = isSample
    ? null
    : {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description,
        image: product.images.map((i) => i.src.lg),
        brand: { "@type": "Brand", name: "MCK Cashmere" },
        offers: {
          "@type": "Offer",
          priceCurrency: "MNT",
          price: product.price,
          availability:
            totalStock(product) > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        },
      };

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          // "<"-г солино: тайлбарт </script> орсон ч хуудас эвдрэхгүй
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="px-5 pt-24 md:px-12 md:pt-32">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Байршил" className="mb-6 text-sm text-cloud/60">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/shop" className="hover:text-snow">
                  Дэлгүүр
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link
                  href={`/shop/${product.category.slug}`}
                  className="hover:text-snow"
                >
                  {product.category.name}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-cloud">
                {product.name}
              </li>
            </ol>
          </nav>

          <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
            <ProductGallery
              slug={product.slug}
              name={product.name}
              images={product.images}
            />

            <section
              aria-labelledby="product-title"
              className="min-w-0 lg:sticky lg:top-28 lg:self-start"
            >
              <p className="mb-4 text-eyebrow text-ember uppercase">
                {product.category.name}
                {product.isNew && (
                  <span className="ml-3 text-cloud">· Шинэ</span>
                )}
              </p>
              <h1
                id="product-title"
                className="font-heading font-sharp text-display-md font-bold text-snow"
              >
                {product.name}
              </h1>
              <p className="mt-4 flex items-center gap-3 text-2xl text-snow">
                {formatMNT(product.price)}
                {isSample && <SampleTag className="text-ember" />}
                <SaveButton
                  slug={product.slug}
                  name={product.name}
                  withLabel
                  className="ml-auto"
                />
              </p>

              <div className="mt-10">
                <ProductOptions
                  slug={product.slug}
                  price={product.price}
                  colors={productColors(product)}
                  sizes={productSizes(product)}
                  variants={product.variants}
                />
              </div>

              <div className="mt-10 border-t border-border">
                {details.map((d, i) => (
                  <details
                    key={d.title}
                    open={i === 0}
                    className="group border-b border-border"
                  >
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-sm font-semibold text-snow [&::-webkit-details-marker]:hidden">
                      {d.title}
                      <span
                        aria-hidden
                        className="text-lg text-cloud/60 transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="pb-6 text-sm leading-relaxed whitespace-pre-line text-cloud/80">
                      {d.body}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section
          aria-labelledby="related-title"
          className="px-5 py-28 md:px-12 md:py-40"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex items-end justify-between gap-6">
              <h2
                id="related-title"
                className="font-heading font-sharp text-display-md font-bold text-snow"
              >
                Ижил ангиллаас
              </h2>
              <Link
                href={`/shop/${product.category.slug}`}
                className="text-sm text-cloud underline underline-offset-4 hover:text-snow"
              >
                Бүгдийг үзэх
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
              {related.map((p) => (
                <li key={p.slug}>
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
      )}

      <Suspense fallback={null}>
        <RecentlyViewed current={product.slug} />
      </Suspense>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="px-5 pt-24 md:px-12 md:pt-32"
    >
      <span className="sr-only">Бараа ачаалж байна…</span>
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div className="aspect-[4/5] animate-pulse bg-night-2" />
        <div className="space-y-4">
          <div className="h-3 w-24 bg-night-3" />
          <div className="h-12 w-3/4 bg-night-2" />
          <div className="h-8 w-32 bg-night-2" />
          <div className="mt-10 h-48 bg-night-2" />
        </div>
      </div>
    </div>
  );
}
