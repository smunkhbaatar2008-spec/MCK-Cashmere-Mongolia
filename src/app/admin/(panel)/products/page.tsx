import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { LocalModeNote } from "@/components/admin/local-mode-note";
import { SetupNotice } from "@/components/admin/setup-notice";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { formatMNT } from "@/lib/format";
import { listAdminProducts, productMode } from "@/lib/products/repo";
import { PRODUCT_STATUS, PRODUCT_STATUSES } from "@/lib/products/schema";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Бараа" };

const PAGE_SIZE = 30;
const LOW_STOCK = 5;

const paramsSchema = z.object({
  q: z.string().trim().max(80).catch(""),
  status: z.enum(PRODUCT_STATUSES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export default function AdminProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  );
}

/** Эрх шалгалт (cookie) энд — хуудасны Suspense дотор. */
async function ProductsContent({
  searchParams,
}: Pick<PageProps<"/admin/products">, "searchParams">) {
  await requireAdmin();
  const mode = productMode();
  const description = "Бараа, зураг, өнгө, хэмжээ, үлдэгдэл.";
  if (mode === "none") {
    return (
      <>
        <AdminPageHeader title="Бараа" description={description} />
        <SetupNotice what="Барааны жагсаалт" />
      </>
    );
  }

  const { q, status, page } = paramsSchema.parse(await searchParams);
  const all = await listAdminProducts();
  const needle = q.toLocaleLowerCase("mn");
  const matched = all.filter((p) =>
    `${p.name} ${p.category.name}`.toLocaleLowerCase("mn").includes(needle),
  );
  const filtered = status
    ? matched.filter((p) => p.status === status)
    : matched;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const href = (s: typeof status, n = 1) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (s) sp.set("status", s);
    if (n > 1) sp.set("page", String(n));
    return `/admin/products${sp.size ? `?${sp}` : ""}`;
  };

  return (
    <>
      <AdminPageHeader
        title="Бараа"
        description={description}
        actions={
          <Link href="/admin/products/new" className={buttonVariants()}>
            Бараа нэмэх
          </Link>
        }
      />
      {mode === "file" && <LocalModeNote />}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Төлвөөр шүүх" className="flex flex-wrap gap-2">
          {[undefined, ...PRODUCT_STATUSES].map((s) => (
            <Link
              key={s ?? "all"}
              href={href(s)}
              aria-current={s === status ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-2 border px-3 text-sm transition-colors",
                s === status
                  ? "border-ember bg-ember/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {s && (
                <span
                  aria-hidden
                  className={cn("size-2 rounded-full", PRODUCT_STATUS[s].dot)}
                />
              )}
              {s ? PRODUCT_STATUS[s].label : "Бүгд"}
              <span className="text-xs tabular-nums opacity-60">
                {s
                  ? matched.filter((p) => p.status === s).length
                  : matched.length}
              </span>
            </Link>
          ))}
        </nav>
        <form
          action="/admin/products"
          role="search"
          className="flex w-full gap-2 sm:w-auto"
        >
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            type="search"
            defaultValue={q}
            aria-label="Бараа хайх"
            placeholder="Нэр, ангилал…"
            className="h-11 min-w-0 flex-1 border border-input bg-card px-3 text-base sm:w-56 sm:text-sm"
          />
          <button className="h-11 border border-border px-4 text-sm hover:border-foreground">
            Хайх
          </button>
        </form>
      </div>

      {shown.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-16 text-center text-muted-foreground">
          {all.length === 0
            ? "Бараа алга. Эхний бараагаа нэмнэ үү."
            : "Тохирох бараа олдсонгүй."}
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {shown.map((p) => {
            const stock = p.variants.reduce((s, v) => s + v.stock, 0);
            return (
              <li key={p.id}>
                <Link
                  href={`/admin/products/${p.id}`}
                  className={cn(
                    "grid grid-cols-[3.5rem_1fr_auto] items-center gap-x-4 gap-y-1 py-3 transition-colors hover:bg-card md:grid-cols-[3.5rem_1.6fr_1fr_1fr_1fr] md:px-3",
                    p.status === "ARCHIVED" && "opacity-60",
                  )}
                >
                  <span className="row-span-2 block aspect-[3/4] overflow-hidden bg-muted md:row-span-1">
                    {p.images[0] && (
                      // eslint-disable-next-line @next/next/no-img-element -- бэлэн жижиг хэмжээ
                      <img
                        src={p.images[0].sm}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-card-foreground">
                      {p.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.category.name}
                      {p.sample && (
                        <span className="ml-2 text-ember">ЖИШЭЭ</span>
                      )}
                    </span>
                  </span>
                  <span className="text-right text-sm tabular-nums md:text-left">
                    {formatMNT(p.price)}
                  </span>
                  <span
                    className={cn(
                      "text-sm tabular-nums",
                      stock === 0
                        ? "text-tone-error"
                        : stock <= LOW_STOCK && "text-tone-warn",
                    )}
                  >
                    {stock === 0 ? "Дууссан" : `${stock} ширхэг`}
                  </span>
                  <span className="flex items-center justify-end gap-2 text-xs text-muted-foreground md:justify-start">
                    <span
                      aria-hidden
                      className={cn(
                        "size-2 rounded-full",
                        PRODUCT_STATUS[p.status].dot,
                      )}
                    />
                    {PRODUCT_STATUS[p.status].label}
                  </span>
                </Link>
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
          {current > 1 ? (
            <Link href={href(status, current - 1)}>← Өмнөх</Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground tabular-nums">
            {current} / {pages}
          </span>
          {current < pages ? (
            <Link href={href(status, current + 1)}>Дараах →</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
