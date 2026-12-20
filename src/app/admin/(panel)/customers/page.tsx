import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { LocalModeNote } from "@/components/admin/local-mode-note";
import { SetupNotice } from "@/components/admin/setup-notice";
import { requireAdmin } from "@/lib/auth/dal";
import {
  customerOrders,
  listCustomers,
  storeMode,
} from "@/lib/customers/store";
import { formatMNT } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/orders/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Хэрэглэгч" };

const PAGE_SIZE = 20;

const paramsSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export default function AdminCustomersPage({
  searchParams,
}: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <CustomersContent searchParams={searchParams} />
    </Suspense>
  );
}

/** "2026.12.17 14:05" — Улаанбаатарын цагаар */
function ubDate(d: Date, withTime = true): string {
  const ub = new Date(d.getTime() + 8 * 3600_000).toISOString();
  const day = ub.slice(0, 10).replaceAll("-", ".");
  return withTime ? `${day} ${ub.slice(11, 16)}` : day;
}

async function CustomersContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/customers">["searchParams"];
}) {
  await requireAdmin();
  const mode = storeMode();
  const header = (
    <AdminPageHeader
      title="Хэрэглэгч"
      description="Бүртгүүлсэн хэрэглэгчид, тэдний мэдээлэл ба захиалгууд."
    />
  );
  if (mode === "none") {
    return (
      <>
        {header}
        <SetupNotice what="Хэрэглэгчид" />
      </>
    );
  }

  const { q, page } = paramsSchema.parse(await searchParams);
  const { customers, total } = await listCustomers({
    q,
    page,
    pageSize: PAGE_SIZE,
  });
  const orders = await Promise.all(customers.map((c) => customerOrders(c.id)));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (p > 1) s.set("page", String(p));
    const str = s.toString();
    return str ? `/admin/customers?${str}` : "/admin/customers";
  };

  return (
    <>
      {header}

      {mode === "file" && <LocalModeNote />}

      <form
        action="/admin/customers"
        className="mb-8 flex max-w-xl gap-2"
        role="search"
      >
        <label htmlFor="q" className="sr-only">
          Хэрэглэгч хайх
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Нэр, утас, имэйл…"
          className="h-11 min-w-0 flex-1 border border-border bg-background px-3 text-sm focus:border-ember focus:outline-none"
        />
        <button className="h-11 shrink-0 bg-ember px-4 text-sm font-semibold text-night hover:bg-ember-strong">
          Хайх
        </button>
        {q && (
          <Link
            href="/admin/customers"
            className="flex h-11 items-center px-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Цэвэрлэх
          </Link>
        )}
      </form>

      <p className="mb-4 text-sm text-muted-foreground">
        Нийт{" "}
        <span className="font-semibold text-foreground tabular-nums">
          {total}
        </span>{" "}
        хэрэглэгч
      </p>

      {customers.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-16 text-center text-muted-foreground">
          {q ? `"${q}" — олдсонгүй.` : "Одоогоор бүртгүүлсэн хэрэглэгч алга."}
        </div>
      ) : (
        <ul className="space-y-3">
          {customers.map((c, idx) => {
            const list = orders[idx];
            return (
              <li key={c.id} className="border border-border bg-card">
                <details className="group">
                  <summary className="grid cursor-pointer list-none grid-cols-2 gap-x-4 gap-y-2 p-4 md:grid-cols-[1.4fr_1fr_0.8fr_1fr_auto] md:items-center md:p-5 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{c.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {c.phone}
                      </p>
                    </div>
                    <p className="min-w-0 truncate text-right text-sm text-muted-foreground md:text-left">
                      {c.email ?? "—"}
                    </p>
                    <p className="text-sm">
                      <span className="font-semibold tabular-nums">
                        {c.orderCount}
                      </span>
                      <span className="text-muted-foreground"> захиалга</span>
                    </p>
                    <p className="text-right text-sm md:text-left">
                      <span className="font-semibold tabular-nums">
                        {formatMNT(c.spent)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {c.lastOrderAt
                          ? `сүүлд ${ubDate(c.lastOrderAt, false)}`
                          : `бүртгэл ${ubDate(c.createdAt, false)}`}
                      </span>
                    </p>
                    <span
                      aria-hidden
                      className="hidden justify-self-end transition-transform group-open:rotate-45 md:block"
                    >
                      +
                    </span>
                  </summary>

                  <div className="grid gap-8 border-t border-border p-4 md:grid-cols-[1fr_1.6fr] md:p-6">
                    <div className="space-y-6 text-sm">
                      <section>
                        <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                          Холбоо барих
                        </h3>
                        <p>{c.name}</p>
                        <p>
                          <a
                            href={`tel:${c.phone}`}
                            className="text-ember hover:underline"
                          >
                            {c.phone}
                          </a>
                        </p>
                        {c.email && (
                          <p>
                            <a
                              href={`mailto:${c.email}`}
                              className="hover:underline"
                            >
                              {c.email}
                            </a>
                          </p>
                        )}
                      </section>
                      <section>
                        <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                          Хаяг
                        </h3>
                        {c.city || c.address ? (
                          <>
                            <p>
                              {[c.city, c.district].filter(Boolean).join(", ")}
                            </p>
                            {c.address && (
                              <p className="whitespace-pre-line text-muted-foreground">
                                {c.address}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-muted-foreground">Оруулаагүй</p>
                        )}
                      </section>
                      <section>
                        <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                          Бүртгүүлсэн
                        </h3>
                        <p className="tabular-nums">{ubDate(c.createdAt)}</p>
                      </section>
                    </div>

                    <section>
                      <h3 className="mb-2 text-eyebrow text-muted-foreground uppercase">
                        Захиалгууд ({list.length})
                      </h3>
                      {list.length === 0 ? (
                        <p className="border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                          Захиалга өгөөгүй.
                        </p>
                      ) : (
                        <ul className="space-y-3">
                          {list.map((o) => (
                            <li
                              key={o.number}
                              className="border border-border p-3 text-sm"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                <p className="font-semibold tracking-wide">
                                  {o.number}
                                  {o.sample && (
                                    <span className="ml-2 text-xs font-normal text-ember">
                                      ЖИШЭЭ
                                    </span>
                                  )}
                                </p>
                                <p className="font-semibold tabular-nums">
                                  {formatMNT(o.total)}
                                </p>
                              </div>
                              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                <span className="tabular-nums">
                                  {ubDate(o.createdAt)}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <span
                                    aria-hidden
                                    className={cn(
                                      "size-2 rounded-full",
                                      ORDER_STATUS[o.status].dot,
                                    )}
                                  />
                                  {ORDER_STATUS[o.status].label}
                                </span>
                                <span
                                  className={cn(
                                    o.paymentStatus === "PAID" &&
                                      "text-tone-ok",
                                  )}
                                >
                                  {PAYMENT_STATUS[o.paymentStatus]}
                                </span>
                              </p>
                              <ul className="mt-2 divide-y divide-border border-t border-border">
                                {o.items.map((i, k) => (
                                  <li
                                    key={k}
                                    className="flex justify-between gap-4 py-2"
                                  >
                                    <span className="min-w-0">
                                      {i.productName}
                                      <span className="block text-xs text-muted-foreground">
                                        {i.colorName} · {i.size} · {i.quantity}{" "}
                                        × {formatMNT(i.unitPrice)}
                                      </span>
                                    </span>
                                    <span className="tabular-nums">
                                      {formatMNT(i.unitPrice * i.quantity)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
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
              href={href(page - 1)}
              className="h-11 border border-border px-4 leading-[2.75rem] hover:border-ember"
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
              href={href(page + 1)}
              className="h-11 border border-border px-4 leading-[2.75rem] hover:border-ember"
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
