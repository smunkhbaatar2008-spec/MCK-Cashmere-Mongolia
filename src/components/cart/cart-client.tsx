"use client";

import Link from "next/link";
import { useOptimistic } from "react";

import { updateCartLine } from "@/app/(site)/cart/actions";
import { ResponsiveImage } from "@/components/responsive-image";
import { buttonVariants } from "@/components/ui/button";
import type { CartItem, CartView } from "@/lib/cart/server";
import { MAX_QTY } from "@/lib/cart/schema";
import { formatMNT } from "@/lib/format";
import { cn } from "@/lib/utils";

import { OrderSummary } from "./order-summary";

type Change = { key: string; qty: number };

/** Дэлгэцэнд түр (optimistic) харуулах дүн — жинхэнэ дүнг сервер дахин тооцож буцаана. */
function applyChange(view: CartView, change: Change): CartView {
  const items = view.items
    .map((i) =>
      i.key === change.key
        ? {
            ...i,
            quantity: change.qty,
            requested: change.qty,
            lineTotal: i.unitPrice * change.qty,
          }
        : i,
    )
    .filter((i) => i.quantity > 0);
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return {
    ...view,
    items,
    subtotal,
    count,
    total: subtotal + (count > 0 ? view.deliveryFee : 0),
  };
}

/**
 * Сагсны жагсаалт. "Хасах" болон тоо өөрчлөхөд ШУУД дэлгэц шинэчлэгдэнэ
 * (useOptimistic), сервер ард нь хадгалаад жинхэнэ дүнгээ буцаана.
 */
export function CartClient({
  view,
  blocked,
}: {
  view: CartView;
  blocked: boolean;
}) {
  const [optimistic, change] = useOptimistic(view, applyChange);

  const submit = async (fd: FormData) => {
    change({ key: String(fd.get("key")), qty: Number(fd.get("qty")) });
    await updateCartLine(fd);
  };

  if (optimistic.items.length === 0) {
    return (
      <div className="mt-12 border-t border-border pt-12">
        <p className="font-heading text-2xl font-semibold text-snow">
          Сагс хоосорлоо.
        </p>
        <Link href="/shop" className={cn(buttonVariants(), "mt-8")}>
          Дэлгүүр үзэх <span aria-hidden>→</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-16">
        <section aria-labelledby="cart-items">
          <h2 id="cart-items" className="sr-only">
            Сагсан дахь бараа
          </h2>
          <ul className="border-t border-border">
            {optimistic.items.map((item) => (
              <CartRow
                key={item.key}
                item={item}
                isSample={view.isSample}
                submit={submit}
              />
            ))}
          </ul>
          <Link
            href="/shop"
            className="mt-6 inline-flex h-11 items-center text-sm text-cloud hover:text-snow"
          >
            <span aria-hidden className="mr-2">
              ←
            </span>{" "}
            Худалдан авалтаа үргэлжлүүлэх
          </Link>
        </section>

        <aside className="lg:sticky lg:top-28">
          <OrderSummary view={optimistic}>
            <Link
              href="/checkout"
              aria-disabled={blocked || undefined}
              className={cn(
                buttonVariants(),
                "mt-6 h-14 w-full text-base",
                blocked && "pointer-events-none opacity-50",
              )}
            >
              Захиалга өгөх <span aria-hidden>→</span>
            </Link>
            <p className="mt-4 text-xs leading-relaxed text-cloud/55">
              Төлбөр: дансаар шилжүүлэх. Үнэ, үлдэгдлийг захиалах үед дахин
              шалгана.
            </p>
          </OrderSummary>
        </aside>
      </div>

      {/* Утсан дээр: доод талд тогтмол — нийт дүн + захиалах товч (нэг товшилт) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-night/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
          <div>
            <p className="text-xs text-cloud/60">
              Нийт · {optimistic.count} бараа
            </p>
            <p className="font-heading text-xl font-bold text-snow tabular-nums">
              {formatMNT(optimistic.total)}
            </p>
          </div>
          <Link
            href="/checkout"
            aria-disabled={blocked || undefined}
            className={cn(
              buttonVariants(),
              "h-12 shrink-0",
              blocked && "pointer-events-none opacity-50",
            )}
          >
            Захиалах <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </>
  );
}

function CartRow({
  item,
  isSample,
  submit,
}: {
  item: CartItem;
  isSample: boolean;
  submit: (fd: FormData) => Promise<void>;
}) {
  const short = item.quantity < item.requested;
  const max = Math.min(item.stock, MAX_QTY);
  const qtyButton =
    "flex h-11 w-11 items-center justify-center text-lg text-cloud transition-colors hover:text-snow disabled:opacity-30";

  return (
    <li className="grid grid-cols-[6rem_1fr] gap-4 border-b border-border py-6 sm:grid-cols-[8rem_1fr] sm:gap-6">
      <Link
        href={`/product/${item.slug}`}
        className="block aspect-[3/4] overflow-hidden bg-night-2"
      >
        {item.image && (
          <ResponsiveImage image={item.image} sizes="128px" alt="" />
        )}
      </Link>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <Link
              href={`/product/${item.slug}`}
              className="font-heading text-lg font-semibold text-snow hover:text-ember"
            >
              {item.name}
            </Link>
            <p className="mt-1 text-[11px] tracking-[0.14em] text-cloud/50 uppercase">
              {item.categoryName}
              {isSample && <span className="ml-2 text-ember/80">ЖИШЭЭ</span>}
            </p>
          </div>
          <p className="text-base font-semibold text-snow tabular-nums">
            {formatMNT(item.lineTotal)}
          </p>
        </div>

        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-cloud/75">
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 rounded-full border border-cloud/25"
              style={{ backgroundColor: item.colorHex }}
            />
            {item.colorName}
          </span>
          <span>Хэмжээ: {item.size}</span>
          <span className="tabular-nums">{formatMNT(item.unitPrice)} / ш</span>
        </p>

        {short && (
          <p className="mt-2 text-sm text-tone-warn">
            {item.stock === 0
              ? "Энэ хувилбар дууссан."
              : `Үлдэгдэл ${item.stock} — ${item.quantity} ширхэгээр тооцлоо.`}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-4 pt-4">
          <div
            className="flex h-11 items-center border border-border"
            role="group"
            aria-label={`${item.name} — тоо ширхэг`}
          >
            <form action={submit}>
              <input type="hidden" name="key" value={item.key} />
              <input type="hidden" name="qty" value={item.quantity - 1} />
              <button
                className={qtyButton}
                aria-label="Нэгээр хасах"
                disabled={item.quantity <= 1}
              >
                −
              </button>
            </form>
            <span
              aria-live="polite"
              className="w-8 text-center text-sm font-semibold text-snow tabular-nums"
            >
              {item.quantity}
            </span>
            <form action={submit}>
              <input type="hidden" name="key" value={item.key} />
              <input type="hidden" name="qty" value={item.quantity + 1} />
              <button
                className={qtyButton}
                aria-label="Нэгээр нэмэх"
                disabled={item.quantity >= max}
              >
                +
              </button>
            </form>
          </div>
          <form action={submit}>
            <input type="hidden" name="key" value={item.key} />
            <input type="hidden" name="qty" value={0} />
            <button
              className="h-11 px-1 text-sm text-cloud/60 underline-offset-4 hover:text-snow hover:underline"
              aria-label={`${item.name}-г сагснаас хасах`}
            >
              Хасах
            </button>
          </form>
        </div>
      </div>
    </li>
  );
}
