import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { LocalModeNote } from "@/components/admin/local-mode-note";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { SetupNotice } from "@/components/admin/setup-notice";
import { requireAdmin } from "@/lib/auth/dal";
import { storeMode } from "@/lib/customers/store";
import { formatMNT } from "@/lib/format";
import { listOrders } from "@/lib/orders/admin";
import {
  ORDER_STATUS,
  ORDER_STATUSES,
  type OrderStatusId,
  PAYMENT_STATUS,
} from "@/lib/orders/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Захиалга" };

const PAGE_SIZE = 20;

const paramsSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export default function AdminOrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

/** "2026.12.17 14:05" — Улаанбаатарын цагаар */
function ubDate(d: Date): string {
  const ub = new Date(d.getTime() + 8 * 3600_000).toISOString();
  return `${ub.slice(0, 10).replaceAll("-", ".")} ${ub.slice(11, 16)}`;
}

/** Эрх шалгалт (cookie) энд — хуудасны Suspense дотор. */
async function OrdersContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/orders">["searchParams"];
}) {
  await requireAdmin();
  const mode = storeMode();
  const header = (
    <AdminPageHeader
      title="Захиалга"
      description="Захиалгын жагсаалт, төлөв өөрчлөх."
    />
  );
  if (mode === "none") {
    return (
      <>
        {header}
        <SetupNotice what="Захиалгууд" />
      </>
    );
  }

  const { status, page } = paramsSchema.parse(await searchParams);
  const { orders, total, counts, all } = await listOrders({
    status,
    page,
    pageSize: PAGE_SIZE,
  });
  const countOf = (s: OrderStatusId) => counts[s];
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: { status?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (p.status) q.set("status", p.status);
    if (p.page && p.page > 1) q.set("page", String(p.page));
    const s = q.toString();
    return s ? `/admin/orders?${s}` : "/admin/orders";
  };

  return (
    <>
      {header}
      {mode === "file" && <LocalModeNote />}

      <nav aria-label="Төлвөөр шүүх" className="mb-8 flex flex-wrap gap-2">
        {[
          { id: undefined, label: "Бүгд", n: all },
          ...ORDER_STATUSES.map((s) => ({
            id: s,
            label: ORDER_STATUS[s].label,
            n: countOf(s),
          })),
        ].map((t) => {
          const active = t.id === status;
          return (
            <Link
              key={t.label}
              href={href({ status: t.id })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-2 border px-3 text-sm transition-colors",
                active
                  ? "border-ember bg-ember/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {t.id && (
                <span
                  aria-hidden
                  className={cn("size-2 rounded-full", ORDER_STATUS[t.id].dot)}
                />
              )}
              {t.label}
              <span className="text-xs tabular-nums opacity-60">{t.n}</span>
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-16 text-center text-muted-foreground">
          {status
            ? "Энэ төлөвтэй захиалга алга."
            : "Одоогоор захиалга ирээгүй байна."}
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const qty = o.items.reduce((s, i) => s + i.quantity, 0);
            return (
              <li key={o.id} className="border border-border bg-card">
                <details className="group">
                  <summary className="grid cursor-pointer list-none grid-cols-2 gap-x-4 gap-y-2 p-4 md:grid-cols-[1.2fr_1fr_1.2fr_auto_auto] md:items-center md:p-5 [&::-webkit-details-marker]:hidden">
                    <div>
                      <p className="font-semibold tracking-wide">{o.number}</p>
                      <p className="text-xs text-muted-foreground">
                        {ubDate(o.createdAt)}
                      </p>
                    </div>
                    <p className="text-right text-sm md:text-left">
                      <span className="font-semibold tabular-nums">
                        {formatMNT(o.total)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {qty} бараа
                      </span>
                    </p>
                    <p className="min-w-0 truncate text-sm">
                      {o.customerName}
                      <span className="block text-xs text-muted-foreground">
                        {o.city}
                      </span>
                    </p>
                    <p className="flex items-center gap-2 text-sm">
                      <span
                        aria-hidden
                        className={cn(
                          "size-2 rounded-full",
                          ORDER_STATUS[o.status].dot,
                        )}
                      />
                      {ORDER_STATUS[o.status].label}
                    </p>
                    <p
                      className={cn(
                        "justify-self-end text-xs font-semibold",
                        o.paymentStatus === "PAID"
                          ? "text-tone-ok"
                          : "text-muted-foreground",
                      )}
                    >
                      {PAYMENT_STATUS[o.paymentStatus]}
                      <span
                        aria-hidden
                        className="ml-3 inline-block transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </p>
                  </summary>

                  <div className="grid gap-8 border-t border-border p-4 md:grid-cols-2 md:p-6">
                    <div className="space-y-6 text-sm">
                      <section>
                        <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                          Хэрэглэгч
                        </h3>
                        <p>{o.customerName}</p>
                        <p>
                          <a
                            href={`tel:${o.phone}`}
                            className="text-ember hover:underline"
                          >
                            {o.phone}
                          </a>
                          {o.email && (
                            <>
                              {" · "}
                              <a
                                href={`mailto:${o.email}`}
                                className="hover:underline"
                              >
                                {o.email}
                              </a>
                            </>
                          )}
                        </p>
                      </section>
                      <section>
                        <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                          Хаяг
                        </h3>
                        <p>
                          {o.city}, {o.district}
                        </p>
                        <p className="whitespace-pre-line text-muted-foreground">
                          {o.address}
                        </p>
                        {o.note && (
                          <p className="mt-2 border-l-2 border-ember pl-3 italic">
                            {o.note}
                          </p>
                        )}
                      </section>
                    </div>
                    <div className="space-y-6">
                      <section>
                        <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                          Бараа
                        </h3>
                        <ul className="divide-y divide-border border-y border-border text-sm">
                          {o.items.map((i, k) => (
                            <li
                              key={k}
                              className="flex justify-between gap-4 py-2.5"
                            >
                              <span className="min-w-0">
                                {i.productName}
                                <span className="block text-xs text-muted-foreground">
                                  {i.colorName} · {i.size} · {i.quantity} ×{" "}
                                  {formatMNT(i.unitPrice)}
                                </span>
                              </span>
                              <span className="tabular-nums">
                                {formatMNT(i.unitPrice * i.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>
                      <OrderStatusForm
                        id={o.id}
                        status={o.status}
                        paymentStatus={o.paymentStatus}
                      />
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav
          aria-label="Хуудаслалт"
          className="mt-8 flex items-center justify-between text-sm"
        >
          {page > 1 ? (
            <Link
              href={href({ status, page: page - 1 })}
              className="h-10 border border-border px-4 leading-10"
            >
              ← Өмнөх
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground tabular-nums">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link
              href={href({ status, page: page + 1 })}
              className="h-10 border border-border px-4 leading-10"
            >
              Дараах →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
