import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { CartSkeleton } from "@/components/cart/cart-skeleton";
import { SampleTag } from "@/components/sample-tag";
import { EmptyState } from "@/components/site/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { SAMPLE } from "@/content/site";
import { getDb } from "@/lib/db";
import { formatMNT } from "@/lib/format";
import { ORDER_STATUS, type OrderStatusId } from "@/lib/orders/labels";
import { SAMPLE_ORDER_COOKIE, sampleOrderSchema } from "@/lib/orders/sample";
import { paymentInstructions, type PaymentMethodId } from "@/lib/payments";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Захиалга хүлээн авлаа",
  robots: { index: false },
};

const paramsSchema = z.object({
  order: z
    .string()
    .regex(/^[\w-]{10,64}$/)
    .optional()
    .catch(undefined),
  sample: z.literal("1").optional().catch(undefined),
});

export default function SuccessPage({
  searchParams,
}: PageProps<"/checkout/success">) {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <SuccessContent searchParams={searchParams} />
    </Suspense>
  );
}

type Summary = {
  number: string;
  total: number;
  count: number;
  status: OrderStatusId;
  payment: PaymentMethodId;
  isSample: boolean;
};

async function loadSummary(
  params: z.infer<typeof paramsSchema>,
): Promise<Summary | null> {
  if (params.order) {
    const db = getDb();
    if (!db) return null;
    const order = await db.order.findUnique({
      where: { publicToken: params.order },
      select: {
        number: true,
        total: true,
        status: true,
        paymentMethod: true,
        items: { select: { quantity: true } },
      },
    });
    if (!order) return null;
    return {
      number: order.number,
      total: order.total,
      count: order.items.reduce((s, i) => s + i.quantity, 0),
      status: order.status,
      payment: order.paymentMethod,
      isSample: false,
    };
  }
  if (params.sample) {
    const raw = (await cookies()).get(SAMPLE_ORDER_COOKIE)?.value;
    if (!raw) return null;
    try {
      const s = sampleOrderSchema.parse(JSON.parse(raw));
      return { ...s, status: "PENDING", isSample: true };
    } catch {
      return null;
    }
  }
  return null;
}

async function SuccessContent({
  searchParams,
}: {
  searchParams: PageProps<"/checkout/success">["searchParams"];
}) {
  const params = paramsSchema.parse(await searchParams);
  const order = await loadSummary(params);

  if (!order) {
    return (
      <EmptyState
        eyebrow="Захиалга"
        title="Захиалга олдсонгүй."
        actions={
          <Link href="/shop" className={buttonVariants()}>
            Дэлгүүр үзэх <span aria-hidden>→</span>
          </Link>
        }
      >
        Холбоос хугацаа нь дууссан эсвэл буруу байна. Асуудал гарвал бидэнтэй
        холбогдоно уу.
      </EmptyState>
    );
  }

  const pay = paymentInstructions(order.payment, order.number);
  const steps = [
    {
      t: "Төлбөрөө шилжүүлнэ",
      d: "Гүйлгээний утгад захиалгын дугаараа заавал бичнэ үү.",
    },
    {
      t: "Бид баталгаажуулна",
      d: "Төлбөр орсны дараа захиалгыг баталгаажуулж, тантай холбогдоно.",
    },
    { t: "Хүргэлт", d: "Таны хаяг руу хүргэнэ." },
  ];

  return (
    <div className="px-5 pt-32 pb-24 md:px-12 md:pt-44 md:pb-36">
      <div className="mx-auto max-w-7xl">
        <div className="success-mark mb-8 flex size-16 items-center justify-center border border-ember text-ember">
          <svg
            viewBox="0 0 24 24"
            className="size-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden
          >
            <path d="M4 12.5l5 5L20 6.5" className="success-mark__path" />
          </svg>
        </div>
        <p className="mb-6 flex items-center gap-3 text-eyebrow text-ember uppercase">
          Захиалга хүлээн авлаа{" "}
          {order.isSample && <SampleTag className="text-cloud" />}
        </p>
        <h1 className="max-w-4xl font-heading font-sharp text-display-xl font-bold text-snow">
          Баярлалаа<span className="text-ember">.</span>
        </h1>
        {order.isSample && (
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-cloud/70">
            Өгөгдлийн сан холбогдоогүй тул энэ бол{" "}
            <strong className="text-snow">ЖИШЭЭ</strong> захиалга —{" "}
            {process.env.NODE_ENV === "production"
              ? "юу ч хадгалагдаагүй, үлдэгдэл хасагдаагүй."
              : "зөвхөн энэ компьютерт хадгалагдлаа."}
          </p>
        )}

        <div className="mt-14 grid gap-px border border-border bg-border md:grid-cols-3">
          <div className="bg-night p-6">
            <p className="text-eyebrow text-cloud/55 uppercase">
              Захиалгын дугаар
            </p>
            <p className="mt-3 font-heading text-2xl font-bold tracking-wide text-snow select-all">
              {order.number}
            </p>
          </div>
          <div className="bg-night p-6">
            <p className="text-eyebrow text-cloud/55 uppercase">
              Нийт дүн · {order.count} бараа
            </p>
            <p className="mt-3 font-heading text-2xl font-bold text-snow tabular-nums">
              {formatMNT(order.total)}
            </p>
          </div>
          <div className="bg-night p-6">
            <p className="text-eyebrow text-cloud/55 uppercase">Төлөв</p>
            <p className="mt-3 flex items-center gap-2 text-lg text-snow">
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  ORDER_STATUS[order.status].dot,
                )}
              />
              {ORDER_STATUS[order.status].label}
            </p>
          </div>
        </div>

        <div className="mt-14 grid gap-14 lg:grid-cols-2">
          <section aria-labelledby="pay-title">
            <h2
              id="pay-title"
              className="font-heading text-2xl font-semibold text-snow"
            >
              {pay.title}
            </h2>
            <dl className="mt-6 divide-y divide-border border-y border-border">
              {pay.details.map((d) => (
                <div
                  key={d.label}
                  className="flex justify-between gap-6 py-4 text-sm"
                >
                  <dt className="text-cloud/60">{d.label}</dt>
                  <dd
                    className={cn(
                      "text-right font-semibold",
                      d.value ? "text-snow select-all" : "text-ember",
                    )}
                  >
                    {d.value ?? SAMPLE}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-6 py-4 text-sm">
                <dt className="text-cloud/60">Шилжүүлэх дүн</dt>
                <dd className="font-semibold text-snow tabular-nums">
                  {formatMNT(order.total)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-cloud/65">
              {pay.note}
            </p>
          </section>

          <section aria-labelledby="next-title">
            <h2
              id="next-title"
              className="font-heading text-2xl font-semibold text-snow"
            >
              Дараагийн алхам
            </h2>
            <ol className="mt-6 space-y-6">
              {steps.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[2.5rem_1fr] gap-4">
                  <span className="flex size-10 items-center justify-center border border-border text-sm text-ember tabular-nums">
                    0{i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-snow">{s.t}</p>
                    <p className="mt-1 text-sm text-cloud/65">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="mt-16 flex flex-wrap gap-3">
          <Link href="/shop" className={buttonVariants()}>
            Дэлгүүр рүү буцах <span aria-hidden>→</span>
          </Link>
          <Link
            href="/contact"
            className={buttonVariants({ variant: "outline" })}
          >
            Холбоо барих
          </Link>
        </div>
      </div>
    </div>
  );
}
