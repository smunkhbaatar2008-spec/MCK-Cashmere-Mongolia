import type { Metadata } from "next";
import { Suspense } from "react";

import { ShopSkeleton, ShopView } from "@/components/shop/shop-view";

export const metadata: Metadata = {
  title: "Дэлгүүр",
  description: "MCK Cashmere — ноолууран цамц, кардиган, ороолт, дагалдах хэрэгсэл.",
};

/** /shop — бүх бараа. Шүүлтүүр URL-ийн query-д тул Suspense дотор уншина (Cache Components). */
export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <Resolved searchParams={searchParams} />
    </Suspense>
  );
}

async function Resolved({ searchParams }: Pick<PageProps<"/shop">, "searchParams">) {
  return <ShopView categorySlug={null} searchParams={await searchParams} />;
}
