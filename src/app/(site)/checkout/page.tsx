import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CartSkeleton } from "@/components/cart/cart-skeleton";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { OrderSummary } from "@/components/cart/order-summary";
import { ResponsiveImage } from "@/components/responsive-image";
import { readProfile } from "@/lib/account/server";
import { getCartView } from "@/lib/cart/server";
import { readCustomerId } from "@/lib/customers/session";
import { getCustomer } from "@/lib/customers/store";
import { formatMNT } from "@/lib/format";

export const metadata: Metadata = {
  title: "Захиалга өгөх",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CheckoutContent />
    </Suspense>
  );
}

async function CheckoutContent() {
  const [view, profile, customerId] = await Promise.all([
    getCartView(),
    readProfile(),
    readCustomerId(),
  ]);
  const customer = customerId ? await getCustomer(customerId) : null;
  // Бүртгэлтэй бол бүртгэлийн мэдээлэл, үгүй бол энэ төхөөрөмжид хадгалсан мэдээлэл
  const defaults = customer
    ? {
        name: customer.name,
        phone: customer.phone,
        email: customer.email ?? "",
        city: customer.city ?? profile?.city ?? "Улаанбаатар",
        district: customer.district ?? profile?.district ?? "",
        address: customer.address ?? profile?.address ?? "",
      }
    : profile
      ? {
          name: profile.name,
          phone: profile.phone,
          email: profile.email ?? "",
          city: profile.city,
          district: profile.district,
          address: profile.address,
        }
      : undefined;
  // Хоосон, эсвэл үлдэгдлийн асуудалтай сагсыг эхлээд сагсны хуудсанд засна
  if (
    view.items.length === 0 ||
    view.hasStockIssue ||
    view.missing > 0 ||
    view.items.some((i) => i.quantity === 0)
  ) {
    redirect("/cart");
  }

  return (
    <div className="px-5 pt-32 pb-24 md:px-12 md:pt-44 md:pb-36">
      <div className="mx-auto max-w-7xl">
        <nav
          aria-label="Алхам"
          className="mb-6 flex items-center gap-3 text-eyebrow uppercase"
        >
          <Link href="/cart" className="text-cloud/55 hover:text-snow">
            Сагс
          </Link>
          <span aria-hidden className="h-px w-6 bg-border" />
          <span className="text-ember" aria-current="step">
            Захиалга
          </span>
          <span aria-hidden className="h-px w-6 bg-border" />
          <span className="text-cloud/35">Баталгаа</span>
        </nav>
        <h1 className="font-heading font-sharp text-display-xl font-bold text-snow">
          Захиалга өгөх<span className="text-ember">.</span>
        </h1>

        <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_400px] lg:items-start lg:gap-20">
          <CheckoutForm
            totalLabel={formatMNT(view.total)}
            defaults={defaults}
          />

          <aside className="order-first lg:sticky lg:top-28 lg:order-none">
            <OrderSummary view={view}>
              <ul className="mt-6 space-y-4 border-t border-border pt-6">
                {view.items.map((i) => (
                  <li
                    key={i.key}
                    className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 text-sm"
                  >
                    <div className="relative aspect-[3/4] overflow-hidden bg-night-3">
                      {i.image && (
                        <ResponsiveImage image={i.image} sizes="56px" alt="" />
                      )}
                      <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center bg-snow px-1 text-[11px] font-semibold text-night tabular-nums">
                        {i.quantity}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-snow">
                        {i.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-cloud/60">
                        {i.colorName} · {i.size}
                      </p>
                    </div>
                    <p className="text-snow tabular-nums">
                      {formatMNT(i.lineTotal)}
                    </p>
                  </li>
                ))}
              </ul>
            </OrderSummary>
          </aside>
        </div>
      </div>
    </div>
  );
}
