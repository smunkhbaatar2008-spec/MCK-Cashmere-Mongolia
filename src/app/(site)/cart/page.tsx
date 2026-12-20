import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CartClient } from "@/components/cart/cart-client";
import { CartSkeleton } from "@/components/cart/cart-skeleton";
import { PendingButton } from "@/components/cart/pending-button";
import { EmptyState } from "@/components/site/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { getCartView } from "@/lib/cart/server";

import { fixCart } from "./actions";

export const metadata: Metadata = { title: "Сагс", robots: { index: false } };

export default function CartPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartContent />
    </Suspense>
  );
}

async function CartContent() {
  const view = await getCartView();

  if (view.items.length === 0) {
    return (
      <EmptyState
        eyebrow="Сагс"
        title="Таны сагс хоосон байна."
        actions={
          <Link href="/shop" className={buttonVariants()}>
            Дэлгүүр үзэх <span aria-hidden>→</span>
          </Link>
        }
      >
        {view.missing > 0
          ? "Сагсан дахь бараа зарагдахаа больсон байна. Шинэ бараануудаас сонгоно уу."
          : "Таалагдсан бараагаа сагсанд нэмээд эндээс захиалгаа өгнө."}
      </EmptyState>
    );
  }

  const blocked =
    view.hasStockIssue ||
    view.missing > 0 ||
    view.items.some((i) => i.quantity === 0);

  return (
    <div className="px-5 pt-32 pb-40 md:px-12 md:pt-44 md:pb-36">
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 text-eyebrow text-ember uppercase">Сагс</p>
        <h1 className="font-heading font-sharp text-display-xl font-bold text-snow">
          Таны сагс<span className="text-ember">.</span>
        </h1>

        {blocked && (
          <div
            role="alert"
            className="mt-10 flex flex-col gap-4 border border-tone-warn/40 bg-tone-warn/10 p-4 text-sm text-snow sm:flex-row sm:items-center sm:justify-between"
          >
            <p>
              <span aria-hidden className="mr-2 text-tone-warn">
                ▲
              </span>
              Зарим барааны үлдэгдэл өөрчлөгдсөн эсвэл зарагдахаа больсон байна.
            </p>
            <form action={fixCart}>
              <PendingButton className="h-11 shrink-0 border border-snow/40 px-4 font-semibold hover:border-snow">
                Сагсаа засах
              </PendingButton>
            </form>
          </div>
        )}

        <CartClient view={view} blocked={blocked} />
      </div>
    </div>
  );
}
