import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Бараа нэмэх" };

export default function NewProductPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await requireAdmin();
  return <ProductEditor product={null} />;
}
