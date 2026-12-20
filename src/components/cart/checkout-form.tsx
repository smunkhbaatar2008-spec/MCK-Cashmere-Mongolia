"use client";

import { useActionState } from "react";

import { placeOrder, type CheckoutState } from "@/app/(site)/checkout/actions";
import { SampleTag } from "@/components/sample-tag";
import { CITIES, orderTerms } from "@/content/site";
import type { CheckoutField } from "@/lib/orders/checkout-schema";
import { PAYMENT_METHODS } from "@/lib/payments";
import { cn } from "@/lib/utils";

const inputCls =
  "h-12 w-full border border-border bg-night px-4 text-base text-snow placeholder:text-cloud/35 transition-colors focus:border-ember focus:outline-none aria-[invalid=true]:border-tone-error-line";

function Field({
  id,
  label,
  error,
  hint,
  optional,
  className,
  children,
}: {
  id: CheckoutField;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-2 flex items-baseline justify-between text-sm text-cloud"
      >
        {label}
        {optional && <span className="text-xs text-cloud/45">заавал биш</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-tone-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-2 text-xs text-cloud/50">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Захиалгын маягт. Шалгалт, үнийн тооцоо бүгд сервер дээр (placeOrder). */
export function CheckoutForm({
  totalLabel,
  defaults,
}: {
  totalLabel: string;
  /** Профайлаас урьдчилан бөглөх утгууд */
  defaults?: Record<string, string>;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(
    placeOrder,
    {},
  );
  const e = state.fieldErrors ?? {};
  const v = state.values ?? defaults ?? {};
  const a11y = (id: CheckoutField) => ({
    id,
    name: id,
    "aria-invalid": e[id] ? true : undefined,
    "aria-describedby": e[id] ? `${id}-error` : undefined,
  });

  return (
    <form action={action} noValidate className="space-y-12">
      {state.error && (
        <p
          role="alert"
          className="border border-tone-error-line/40 bg-tone-error-line/10 p-4 text-sm text-tone-error"
        >
          {state.error}
        </p>
      )}

      {/* Бот барих: хүнд харагдахгүй */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label>
          Компани
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="space-y-5">
        <legend className="mb-6 flex items-baseline gap-3 font-heading text-xl font-semibold text-snow">
          <span className="text-sm text-ember tabular-nums">01</span> Холбоо
          барих
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="name" label="Нэр" error={e.name}>
            <input
              {...a11y("name")}
              autoComplete="name"
              defaultValue={v.name}
              className={inputCls}
              required
            />
          </Field>
          <Field
            id="phone"
            label="Утас"
            error={e.phone}
            hint="8 оронтой дугаар"
          >
            <input
              {...a11y("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              defaultValue={v.phone}
              className={inputCls}
              required
            />
          </Field>
        </div>
        <Field id="email" label="Имэйл" error={e.email} optional>
          <input
            {...a11y("email")}
            type="email"
            autoComplete="email"
            defaultValue={v.email}
            className={inputCls}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-6 flex items-baseline gap-3 font-heading text-xl font-semibold text-snow">
          <span className="text-sm text-ember tabular-nums">02</span> Хүргэлтийн
          хаяг
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="city" label="Хот / аймаг" error={e.city}>
            <select
              {...a11y("city")}
              defaultValue={v.city ?? "Улаанбаатар"}
              autoComplete="address-level1"
              className={cn(
                inputCls,
                "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22><path d=%22M1 1l5 5 5-5%22 stroke=%22%23cbcdc8%22 fill=%22none%22/></svg>')] bg-[position:right_1rem_center] bg-no-repeat pr-10",
              )}
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field id="district" label="Дүүрэг / сум" error={e.district}>
            <input
              {...a11y("district")}
              autoComplete="address-level2"
              defaultValue={v.district}
              className={inputCls}
              required
            />
          </Field>
        </div>
        <Field
          id="address"
          label="Дэлгэрэнгүй хаяг"
          error={e.address}
          hint="Хороо, байр, орц, тоот"
        >
          <textarea
            {...a11y("address")}
            rows={3}
            autoComplete="street-address"
            defaultValue={v.address}
            className={cn(inputCls, "h-auto py-3")}
            required
          />
        </Field>
        <Field id="note" label="Нэмэлт тайлбар" error={e.note} optional>
          <textarea
            {...a11y("note")}
            rows={2}
            defaultValue={v.note}
            className={cn(inputCls, "h-auto py-3")}
          />
        </Field>
        <p className="flex flex-wrap items-center gap-2 text-xs text-cloud/55">
          Хүргэлтийн нөхцөл:{" "}
          {orderTerms.delivery ?? <SampleTag className="text-ember" />}
        </p>
      </fieldset>

      <fieldset>
        <legend className="mb-6 flex items-baseline gap-3 font-heading text-xl font-semibold text-snow">
          <span className="text-sm text-ember tabular-nums">03</span> Төлбөр
        </legend>
        <div className="space-y-3">
          {PAYMENT_METHODS.map((m) => (
            <label
              key={m.id}
              className={cn(
                "flex items-start gap-4 border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember",
                m.available
                  ? "cursor-pointer border-border has-[:checked]:border-ember has-[:checked]:bg-ember/5"
                  : "cursor-not-allowed border-border/60 opacity-50",
              )}
            >
              <input
                type="radio"
                name="payment"
                value={m.id}
                defaultChecked={m.id === "BANK_TRANSFER"}
                disabled={!m.available}
                className="mt-1 size-4 accent-[var(--color-ember)]"
              />
              <span>
                <span className="block text-sm font-semibold text-snow">
                  {m.label}
                </span>
                <span className="mt-1 block text-xs text-cloud/60">
                  {m.description}
                </span>
              </span>
            </label>
          ))}
        </div>
        {e.payment && (
          <p className="mt-2 text-sm text-tone-error">{e.payment}</p>
        )}
      </fieldset>

      <div className="space-y-5 border-t border-border pt-8">
        <label className="flex items-start gap-3 text-sm text-cloud">
          <input
            type="checkbox"
            name="remember"
            defaultChecked={
              state.values ? state.values.remember === "on" : true
            }
            className="mt-0.5 size-4 shrink-0 accent-[var(--color-ember)]"
          />
          <span>
            Мэдээллээ энэ төхөөрөмж дээр хадгалах
            <span className="block text-xs text-cloud/50">
              Дараагийн удаа маягт автоматаар бөглөгдөнө. Профайлаас устгаж
              болно.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-cloud">
          <input
            type="checkbox"
            name="agree"
            defaultChecked={v.agree === "on"}
            aria-invalid={e.agree ? true : undefined}
            aria-describedby={e.agree ? "agree-error" : undefined}
            className="mt-0.5 size-4 shrink-0 accent-[var(--color-ember)]"
          />
          <span>
            Захиалгын болон буцаалтын нөхцөлийг зөвшөөрч байна{" "}
            {orderTerms.returns ? null : (
              <SampleTag className="ml-1 text-ember" />
            )}
          </span>
        </label>
        {e.agree && (
          <p id="agree-error" className="-mt-3 text-sm text-tone-error">
            {e.agree}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="flex h-14 w-full items-center justify-center gap-3 bg-ember text-base font-semibold text-night transition-colors hover:bg-ember-strong disabled:opacity-60"
        >
          {pending ? (
            "Илгээж байна…"
          ) : (
            <>
              Захиалга батлах <span className="font-normal opacity-60">·</span>
              <span className="tabular-nums">{totalLabel}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
