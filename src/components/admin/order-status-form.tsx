"use client";

import { useActionState } from "react";

import {
  type OrderUpdateState,
  updateOrder,
} from "@/app/admin/(panel)/orders/actions";
import {
  ORDER_STATUS,
  ORDER_STATUSES,
  type OrderStatusId,
  PAYMENT_STATUS,
  PAYMENT_STATUSES,
  type PaymentStatusId,
} from "@/lib/orders/labels";

const selectCls =
  "h-10 w-full border border-border bg-background px-3 text-sm text-foreground focus:border-ember focus:outline-none disabled:opacity-50";

/** Захиалгын төлөв солих жижиг маягт (сервер дээр эрх, утгыг дахин шалгана). */
export function OrderStatusForm({
  id,
  status,
  paymentStatus,
}: {
  id: string;
  status: OrderStatusId;
  paymentStatus: PaymentStatusId;
}) {
  const [state, action, pending] = useActionState<OrderUpdateState, FormData>(
    updateOrder,
    {},
  );
  const locked = status === "CANCELLED";

  return (
    <form
      action={action}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
    >
      <input type="hidden" name="id" value={id} />
      <label className="text-xs text-muted-foreground">
        Төлөв
        <select
          name="status"
          defaultValue={status}
          disabled={locked}
          className={`${selectCls} mt-1.5`}
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS[s].label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-muted-foreground">
        Төлбөр
        <select
          name="paymentStatus"
          defaultValue={paymentStatus}
          className={`${selectCls} mt-1.5`}
        >
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PAYMENT_STATUS[s]}
            </option>
          ))}
        </select>
      </label>
      {locked && <input type="hidden" name="status" value="CANCELLED" />}
      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-ember px-4 text-sm font-semibold text-night transition-colors hover:bg-ember-strong disabled:opacity-50"
      >
        {pending ? "Хадгалж…" : "Хадгалах"}
      </button>
      <p aria-live="polite" className="text-xs sm:col-span-3">
        {state.ok && <span className="text-tone-ok">Хадгалагдлаа.</span>}
        {state.error && <span className="text-tone-error">{state.error}</span>}
      </p>
    </form>
  );
}
