"use client";

import { useActionState } from "react";

import { type ProfileState, saveProfile } from "@/app/(site)/account/actions";
import { CITIES } from "@/content/site";
import type { ProfileField } from "@/lib/account/schema";
import { cn } from "@/lib/utils";

const inputCls =
  "h-12 w-full border border-border bg-night px-4 text-base text-snow placeholder:text-cloud/35 transition-colors focus:border-ember focus:outline-none aria-[invalid=true]:border-tone-error-line";

/** Профайлын мэдээлэл засах маягт. */
export function ProfileForm({
  defaults,
  phoneLocked = false,
}: {
  defaults: Record<string, string>;
  /** Нэвтэрсэн хэрэглэгчийн утас = нэвтрэх нэр, өөрчлөхгүй */
  phoneLocked?: boolean;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    saveProfile,
    {},
  );
  const e = state.fieldErrors ?? {};
  const v = state.values ?? defaults;

  const field = (
    id: ProfileField,
    label: string,
    input: React.ReactNode,
    opts: { optional?: boolean; full?: boolean } = {},
  ) => (
    <div className={cn(opts.full && "sm:col-span-2")}>
      <label
        htmlFor={`p-${id}`}
        className="mb-2 flex items-baseline justify-between text-sm text-cloud"
      >
        {label}
        {opts.optional && (
          <span className="text-xs text-cloud/45">заавал биш</span>
        )}
      </label>
      {input}
      {e[id] && (
        <p id={`p-${id}-error`} className="mt-2 text-sm text-tone-error">
          {e[id]}
        </p>
      )}
    </div>
  );
  const a11y = (id: ProfileField) => ({
    id: `p-${id}`,
    name: id,
    "aria-invalid": e[id] ? true : undefined,
    "aria-describedby": e[id] ? `p-${id}-error` : undefined,
  });

  return (
    <form action={action} noValidate className="grid gap-5 sm:grid-cols-2">
      {field(
        "name",
        "Нэр",
        <input
          {...a11y("name")}
          autoComplete="name"
          defaultValue={v.name}
          className={inputCls}
        />,
      )}
      {field(
        "phone",
        "Утас",
        <input
          {...a11y("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          defaultValue={v.phone}
          readOnly={phoneLocked}
          className={cn(
            inputCls,
            phoneLocked && "cursor-not-allowed text-cloud/60",
          )}
        />,
      )}
      {field(
        "email",
        "Имэйл",
        <input
          {...a11y("email")}
          type="email"
          autoComplete="email"
          defaultValue={v.email}
          className={inputCls}
        />,
        { optional: true, full: true },
      )}
      {field(
        "city",
        "Хот / аймаг",
        <select
          {...a11y("city")}
          defaultValue={v.city || "Улаанбаатар"}
          className={inputCls}
        >
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>,
      )}
      {field(
        "district",
        "Дүүрэг / сум",
        <input
          {...a11y("district")}
          defaultValue={v.district}
          className={inputCls}
        />,
        {
          optional: true,
        },
      )}
      {field(
        "address",
        "Дэлгэрэнгүй хаяг",
        <textarea
          {...a11y("address")}
          rows={3}
          defaultValue={v.address}
          className={cn(inputCls, "h-auto py-3")}
        />,
        { optional: true, full: true },
      )}

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="h-12 bg-ember px-6 text-sm font-semibold text-night transition-colors hover:bg-ember-strong disabled:opacity-60"
        >
          {pending ? "Хадгалж байна…" : "Хадгалах"}
        </button>
        <p aria-live="polite" className="text-sm">
          {state.ok && (
            <span
              key={state.at}
              className="cart-toast inline-block text-tone-ok"
            >
              Хадгалагдлаа.
            </span>
          )}
          {state.fieldErrors && (
            <span className="text-tone-error">Алдааг засна уу.</span>
          )}
        </p>
      </div>
    </form>
  );
}
