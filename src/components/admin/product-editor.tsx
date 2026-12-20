import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { LocalModeNote } from "@/components/admin/local-mode-note";
import { SetupNotice } from "@/components/admin/setup-notice";
import {
  type AdminProduct,
  listAdminCategories,
  listAdminProducts,
  productMode,
} from "@/lib/products/repo";

import { ProductForm } from "./product-form";

/** Нэмэх, засах хуудсын нийтлэг хэсэг. Дуудагч нь эрхийг аль хэдийн шалгасан байна. */
export async function ProductEditor({
  product,
}: {
  product: AdminProduct | null;
}) {
  const mode = productMode();
  const header = (
    <>
      <Link
        href="/admin/products"
        className="mb-4 inline-flex h-11 items-center text-sm text-muted-foreground hover:text-foreground"
      >
        ← Бүх бараа
      </Link>
      <AdminPageHeader
        title={product ? product.name : "Бараа нэмэх"}
        actions={
          product?.status === "ACTIVE" && (
            <Link
              href={`/product/${product.slug}`}
              className="flex h-11 items-center text-sm text-ember hover:text-foreground"
            >
              Дэлгүүрт харах →
            </Link>
          )
        }
      />
    </>
  );
  if (mode === "none") {
    return (
      <>
        {header}
        <SetupNotice what="Бараа нэмэх, засах хэсэг" />
      </>
    );
  }

  const [categories, products] = await Promise.all([
    listAdminCategories(),
    listAdminProducts(),
  ]);
  // Өмнө хэрэглэсэн өнгөнүүд — нэг товшилтоор нэмнэ
  const known = new Map<string, string>();
  for (const p of products)
    for (const v of p.variants)
      if (!known.has(v.colorName)) known.set(v.colorName, v.colorHex);

  return (
    <>
      {header}
      {mode === "file" && <LocalModeNote />}
      <ProductForm
        id={product?.id ?? null}
        categories={categories}
        knownColors={[...known]
          .slice(0, 16)
          .map(([name, hex]) => ({ name, hex }))}
        initial={
          product && {
            name: product.name,
            price: product.price,
            category: product.category.slug,
            description: product.description,
            composition: product.composition,
            care: product.care,
            status: product.status,
            isNew: product.isNew,
            images: product.images,
            variants: product.variants,
          }
        }
      />
    </>
  );
}
