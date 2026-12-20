import { SampleTag } from "@/components/sample-tag";
import { orderTerms } from "@/content/site";
import type { CartView } from "@/lib/cart/server";
import { formatMNT } from "@/lib/format";

/** Захиалгын дүнгийн хэсэг (сагс, захиалга хоёр хуудсанд). Бүх тоо серверээс. */
export function OrderSummary({
  view,
  children,
}: {
  view: CartView;
  children?: React.ReactNode;
}) {
  return (
    <div className="border border-border bg-night-2/60 p-5 md:p-7">
      <h2 className="text-eyebrow text-cloud/60 uppercase">Захиалгын дүн</h2>
      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-cloud/70">Бараа ({view.count})</dt>
          <dd className="text-snow tabular-nums">{formatMNT(view.subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-cloud/70">Хүргэлт</dt>
          <dd className="text-right text-snow">
            {orderTerms.delivery ?? (
              <span className="inline-flex items-center gap-2 text-cloud/70">
                Тохиролцоно <SampleTag className="text-ember" />
              </span>
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-border pt-5">
        <span className="text-sm text-cloud">Нийт</span>
        <span className="font-heading font-sharp text-3xl font-bold text-snow tabular-nums">
          {formatMNT(view.total)}
        </span>
      </div>
      {view.isSample && (
        <p className="mt-3 text-xs leading-relaxed text-cloud/55">
          <SampleTag className="mr-1.5 text-ember" />
          Үнэ, бараа нь жишээ — бодит захиалга үүсэхгүй.
        </p>
      )}
      {children}
    </div>
  );
}
