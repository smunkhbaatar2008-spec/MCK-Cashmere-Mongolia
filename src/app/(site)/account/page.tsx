import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthPanel } from "@/components/account/auth-panel";
import { ProfileForm } from "@/components/account/profile-form";
import { CartSkeleton } from "@/components/cart/cart-skeleton";
import { PendingButton } from "@/components/cart/pending-button";
import { SampleTag } from "@/components/sample-tag";
import { buttonVariants } from "@/components/ui/button";
import { readOrderRefs, readProfile } from "@/lib/account/server";
import {
  isCustomerAuthConfigured,
  readCustomerId,
} from "@/lib/customers/session";
import {
  type Customer,
  type CustomerOrder,
  customerOrders,
  getCustomer,
  storeMode,
} from "@/lib/customers/store";
import { getDb } from "@/lib/db";
import { formatMNT } from "@/lib/format";
import {
  ORDER_STATUS,
  type OrderStatusId,
  PAYMENT_STATUS,
  type PaymentStatusId,
} from "@/lib/orders/labels";
import { cn } from "@/lib/utils";

import { deleteAccount, logout } from "./actions";

export const metadata: Metadata = {
  title: "Миний профайл",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <AccountContent />
    </Suspense>
  );
}

type OrderRow = {
  number: string;
  token?: string | null;
  total: number;
  count: number;
  at: Date;
  status: OrderStatusId;
  payment: PaymentStatusId;
  sample: boolean;
  items?: CustomerOrder["items"];
};

/** "2026.12.17" — Улаанбаатарын цагаар */
function ubDay(d: Date): string {
  return new Date(d.getTime() + 8 * 3600_000)
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", ".");
}

/** Нэвтрээгүй үед: энэ төхөөрөмжөөс өгсөн захиалгууд */
async function deviceOrders(): Promise<OrderRow[]> {
  const refs = await readOrderRefs();
  const db = getDb();
  const tokens = refs.flatMap((r) => (r.t ? [r.t] : []));
  const live =
    db && tokens.length > 0
      ? await db.order.findMany({
          where: { publicToken: { in: tokens } },
          select: {
            publicToken: true,
            status: true,
            paymentStatus: true,
            total: true,
          },
        })
      : [];
  return refs.map((r) => {
    const l = live.find((o) => o.publicToken === r.t);
    return {
      number: r.n,
      token: r.t,
      total: l?.total ?? r.total,
      count: r.count,
      at: new Date(r.at),
      status: l?.status ?? "PENDING",
      payment: l?.paymentStatus ?? "UNPAID",
      sample: r.sample,
    };
  });
}

async function AccountContent() {
  const customerId = await readCustomerId();
  const customer = customerId ? await getCustomer(customerId) : null;
  return customer ? <SignedIn customer={customer} /> : <Guest />;
}

// ── Нэвтэрсэн ──────────────────────────────────────────────

async function SignedIn({ customer }: { customer: Customer }) {
  const orders: OrderRow[] = (await customerOrders(customer.id)).map((o) => ({
    number: o.number,
    token: o.publicToken,
    total: o.total,
    count: o.items.reduce((s, i) => s + i.quantity, 0),
    at: o.createdAt,
    status: o.status,
    payment: o.paymentStatus,
    sample: o.sample,
    items: o.items,
  }));
  const spent = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((s, o) => s + o.total, 0);

  return (
    <Shell
      title={
        <>
          Сайн байна уу,
          <br />
          {customer.name.split(/\s+/)[0]}
          <span className="text-ember">.</span>
        </>
      }
      note={`Бүртгэлтэй хэрэглэгч · ${ubDay(customer.createdAt)}-с хойш`}
      stats={[
        ["Захиалга", String(orders.length)],
        ["Нийт дүн", formatMNT(spent)],
        ["Утас", customer.phone],
      ]}
    >
      <section aria-labelledby="orders-title">
        <SectionTitle id="orders-title" n="01">
          Миний захиалгууд
        </SectionTitle>
        <OrderList orders={orders} />
      </section>

      <section aria-labelledby="info-title">
        <SectionTitle id="info-title" n="02">
          Миний мэдээлэл
        </SectionTitle>
        <ProfileForm
          phoneLocked
          defaults={{
            name: customer.name,
            phone: customer.phone,
            email: customer.email ?? "",
            city: customer.city ?? "Улаанбаатар",
            district: customer.district ?? "",
            address: customer.address ?? "",
          }}
        />
        <form action={logout} className="mt-10 border-t border-border pt-6">
          <PendingButton className="h-11 border border-border px-5 text-sm text-snow transition-colors hover:border-snow">
            Гарах
          </PendingButton>
        </form>
      </section>
    </Shell>
  );
}

// ── Зочин ──────────────────────────────────────────────────

async function Guest() {
  const [profile, orders] = await Promise.all([readProfile(), deviceOrders()]);
  const disabledReason = !isCustomerAuthConfigured()
    ? "Бүртгэл түр ажиллахгүй байна (AUTH_SECRET тохируулаагүй)."
    : storeMode() === "none"
      ? "Бүртгэл түр ажиллахгүй байна (өгөгдлийн сан холбогдоогүй)."
      : undefined;

  return (
    <Shell
      title={
        <>
          Миний профайл<span className="text-ember">.</span>
        </>
      }
      note="Бүртгүүлбэл захиалгын түүх тань хадгалагдаж, дараагийн захиалга хурдан болно."
    >
      <section aria-labelledby="auth-title">
        <SectionTitle id="auth-title" n="01">
          Нэвтрэх / Бүртгүүлэх
        </SectionTitle>
        <AuthPanel disabledReason={disabledReason} />
      </section>

      <section aria-labelledby="orders-title">
        <SectionTitle id="orders-title" n="02">
          Энэ төхөөрөмжийн захиалгууд
        </SectionTitle>
        <OrderList orders={orders} />
        {(profile || orders.length > 0) && (
          <form
            action={deleteAccount}
            className="mt-10 border-t border-border pt-6"
          >
            <p className="text-sm text-cloud/60">
              Энэ төхөөрөмжөөс хадгалсан мэдээлэл, захиалгын түүхээ устгах.
            </p>
            <PendingButton className="mt-3 h-11 border border-tone-error-line/50 px-4 text-sm text-tone-error transition-colors hover:bg-tone-error-line/10">
              Мэдээллээ устгах
            </PendingButton>
          </form>
        )}
      </section>
    </Shell>
  );
}

// ── Хэсгүүд ────────────────────────────────────────────────

function Shell({
  title,
  note,
  stats,
  children,
}: {
  title: React.ReactNode;
  note: string;
  stats?: [string, string][];
  children: React.ReactNode;
}) {
  return (
    <div className="px-5 pt-32 pb-24 md:px-12 md:pt-44 md:pb-36">
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 text-eyebrow text-ember uppercase">Профайл</p>
        <h1 className="font-heading font-sharp text-display-xl font-bold text-snow">
          {title}
        </h1>
        <p className="mt-6 flex max-w-2xl gap-3 text-sm leading-relaxed text-cloud/70">
          <span aria-hidden className="mt-0.5 text-ember">
            ●
          </span>
          {note}
        </p>

        {stats && (
          <dl className="mt-12 grid grid-cols-2 gap-px border border-border bg-border md:grid-cols-3">
            {stats.map(([k, v], i) => (
              <div
                key={k}
                className={cn(
                  "bg-night p-5 md:p-6",
                  i === 2 && "col-span-2 md:col-span-1",
                )}
              >
                <dt className="text-eyebrow text-cloud/55 uppercase">{k}</dt>
                <dd className="mt-2 font-heading text-3xl font-bold text-snow tabular-nums">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-16 grid gap-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          {children}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({
  id,
  n,
  children,
}: {
  id: string;
  n: string;
  children: React.ReactNode;
}) {
  return (
    <h2
      id={id}
      className="mb-6 flex items-baseline gap-3 font-heading text-2xl font-semibold text-snow"
    >
      <span className="text-sm text-ember tabular-nums">{n}</span> {children}
    </h2>
  );
}

function OrderList({ orders }: { orders: OrderRow[] }) {
  if (orders.length === 0) {
    return (
      <div className="border border-dashed border-border px-6 py-14 text-center">
        <p className="text-cloud/70">Одоогоор захиалга алга.</p>
        <Link href="/shop" className={cn(buttonVariants(), "mt-6")}>
          Дэлгүүр үзэх <span aria-hidden>→</span>
        </Link>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border border-y border-border">
      {orders.map((o) => (
        <li key={o.number} className="py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold tracking-wide text-snow">
                {o.token ? (
                  <Link
                    href={`/checkout/success?order=${encodeURIComponent(o.token)}`}
                    className="hover:text-ember"
                  >
                    {o.number}
                  </Link>
                ) : (
                  o.number
                )}
                {o.sample && <SampleTag className="text-ember" />}
              </p>
              <p className="mt-1 text-xs text-cloud/55">
                {ubDay(o.at)} · {o.count} бараа · {PAYMENT_STATUS[o.payment]}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold text-snow tabular-nums">
                {formatMNT(o.total)}
              </p>
              <p className="mt-1 flex items-center justify-end gap-2 text-xs text-cloud/70">
                <span
                  aria-hidden
                  className={cn(
                    "size-2 rounded-full",
                    ORDER_STATUS[o.status].dot,
                  )}
                />
                {ORDER_STATUS[o.status].label}
              </p>
            </div>
          </div>
          {o.items && o.items.length > 0 && (
            <ul className="mt-3 space-y-1 border-l border-border pl-3 text-sm text-cloud/75">
              {o.items.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    <Link
                      href={`/product/${i.productSlug}`}
                      className="text-snow hover:text-ember"
                    >
                      {i.productName}
                    </Link>{" "}
                    · {i.colorName} · {i.size} × {i.quantity}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatMNT(i.unitPrice * i.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
