import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminProduct } from "@/lib/products/repo";

export const metadata: Metadata = { title: "Бараа засах" };

export default function EditProductPage({
  params,
}: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<"/admin/products/[id]">, "params">) {
  await requireAdmin();
  const product = await getAdminProduct((await params).id);
  if (!product) notFound();
  return <ProductEditor product={product} />;
}
