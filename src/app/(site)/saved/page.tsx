import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { CartSkeleton } from "@/components/cart/cart-skeleton";
import { ProductCard } from "@/components/product/product-card";
import { EmptyState } from "@/components/site/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { getCatalog } from "@/lib/catalog/source";
import { MAX_SAVED, parseSlugs, SAVED_COOKIE } from "@/lib/prefs/slugs";

import { SavedList } from "./saved-list";

export const metadata: Metadata = {
  title: "Хадгалсан бараа",
  robots: { index: false },
};

export default function SavedPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <SavedContent />
    </Suspense>
  );
}

async function SavedContent() {
  const slugs = parseSlugs(
    (await cookies()).get(SAVED_COOKIE)?.value,
    MAX_SAVED,
  );
  const { products, isSample } = await getCatalog();
  const items = slugs.flatMap((slug) => {
    const p = products.find((x) => x.slug === slug);
    return p
      ? [{ slug, card: <ProductCard product={p} isSample={isSample} /> }]
      : [];
  });

  return (
    <SavedList
      items={items}
      empty={
        <EmptyState
          eyebrow="Хадгалсан"
          title="Одоогоор хоосон."
          actions={
            <Link href="/shop" className={buttonVariants()}>
              Дэлгүүр үзэх <span aria-hidden>→</span>
            </Link>
          }
        >
          Таалагдсан барааныхаа зүрхэн дээр дарвал энд хадгалагдана.
        </EmptyState>
      }
    />
  );
}
