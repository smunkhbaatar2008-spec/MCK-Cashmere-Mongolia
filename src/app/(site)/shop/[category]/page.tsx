import type { Metadata } from "next";
import { Suspense } from "react";

import { ShopSkeleton, ShopView } from "@/components/shop/shop-view";
import { getCatalog } from "@/lib/catalog/source";

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  const catalog = await getCatalog();
  const c = catalog.categories.find((x) => x.slug === category);
  if (!c) return { title: "Ангилал олдсонгүй" };
  return { title: c.name, description: c.description ?? `MCK Cashmere — ${c.name}` };
}

/** /shop/[ангилал] — тухайн ангиллын бараа. Байхгүй ангилал → 404. */
export default function CategoryPage({ params, searchParams }: PageProps<"/shop/[category]">) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <Resolved params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Resolved({ params, searchParams }: Pick<PageProps<"/shop/[category]">, "params" | "searchParams">) {
  const [{ category }, sp] = await Promise.all([params, searchParams]);
  return <ShopView categorySlug={decodeURIComponent(category)} searchParams={sp} />;
}
