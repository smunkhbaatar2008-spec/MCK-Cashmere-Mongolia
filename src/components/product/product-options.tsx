"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";

import { addToCart, type AddToCartState } from "@/app/(site)/cart/actions";
import { MAX_QTY } from "@/lib/cart/schema";
import type { Color, Variant } from "@/lib/catalog/types";
import { formatMNT } from "@/lib/format";
import { cn } from "@/lib/utils";

type ProductOptionsProps = {
  slug: string;
  price: number;
  colors: Color[];
  sizes: string[];
  variants: Variant[];
};

function stockLabel(stock: number | null) {
  if (stock === null)
    return { text: "Хэмжээгээ сонгоно уу", tone: "muted" as const };
  if (stock === 0)
    return { text: "Энэ хувилбар дууссан", tone: "out" as const };
  if (stock <= 3)
    return { text: `Цөөн үлдсэн — ${stock} ширхэг`, tone: "low" as const };
  return { text: "Бэлэн байгаа", tone: "ok" as const };
}

/**
 * Өнгө, хэмжээ сонгох. Үлдэгдэл энд зөвхөн харуулах зорилготой —
 * сагсанд нэмэх, захиалах үед сервер дахин шалгана.
 */
export function ProductOptions({
  slug,
  price,
  colors,
  sizes,
  variants,
}: ProductOptionsProps) {
  const firstAvailable = variants.find((v) => v.stock > 0) ?? variants[0];
  const [color, setColor] = useState(
    firstAvailable?.colorName ?? colors[0]?.name,
  );
  const [size, setSize] = useState<string | null>(
    sizes.length === 1 ? sizes[0] : null,
  );

  const stockOf = (c: string, s: string) =>
    variants.find((v) => v.colorName === c && v.size === s)?.stock ?? 0;
  const colorHasStock = (c: string) =>
    variants.some((v) => v.colorName === c && v.stock > 0);
  const current = size ? stockOf(color, size) : null;
  const status = stockLabel(current);
  const [qty, setQty] = useState(1);
  const maxQty = Math.max(1, Math.min(current ?? 1, MAX_QTY));
  const safeQty = Math.min(qty, maxQty);
  const [state, formAction, pending] = useActionState<AddToCartState, FormData>(
    addToCart,
    { status: "idle" },
  );
  const canAdd = size !== null && (current ?? 0) > 0;

  // Утсан дээр: үндсэн товч дэлгэцээс гарахад доод талд тогтмол товч гарна (хөл хэсэг дээр нуугдана)
  const rootRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const form = formRef.current;
    const footer = document.querySelector("footer");
    if (!form) return;
    const visible = new Map<Element, boolean>([[form, true]]);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) visible.set(e.target, e.isIntersecting);
      setShowBar(![...visible.values()].some(Boolean));
    });
    io.observe(form);
    if (footer) io.observe(footer);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="scroll-mt-24 space-y-8">
      <fieldset>
        <legend className="mb-3 flex w-full justify-between text-sm">
          <span className="text-cloud/60">Өнгө</span>
          <span className="font-semibold text-snow">{color}</span>
        </legend>
        <div className="flex flex-wrap gap-3">
          {colors.map((c) => {
            const active = c.name === color;
            const out = !colorHasStock(c.name);
            return (
              <label
                key={c.name}
                className={cn(
                  "relative flex size-12 cursor-pointer items-center justify-center rounded-full border-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember",
                  active
                    ? "border-snow"
                    : "border-transparent hover:border-cloud/40",
                )}
                title={c.name}
              >
                <input
                  type="radio"
                  name="color"
                  value={c.name}
                  checked={active}
                  onChange={() => setColor(c.name)}
                  className="sr-only"
                  aria-label={`${c.name}${out ? " (дууссан)" : ""}`}
                />
                <span
                  className="size-9 rounded-full border border-cloud/25"
                  style={{ backgroundColor: c.hex }}
                />
                {out && (
                  <span
                    aria-hidden
                    className="absolute h-0.5 w-10 rotate-45 bg-cloud/70"
                  />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm text-cloud/60">Хэмжээ</legend>
        <div className="grid grid-cols-5 gap-2">
          {sizes.map((s) => {
            const st = stockOf(color, s);
            const active = s === size;
            return (
              <label
                key={s}
                className={cn(
                  "relative flex h-12 cursor-pointer items-center justify-center border text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember",
                  sizes.length === 1 && "col-span-5",
                  active
                    ? "border-snow bg-snow font-semibold text-night"
                    : st === 0
                      ? "border-border text-cloud/35 line-through"
                      : "border-border text-cloud hover:border-cloud/50",
                )}
              >
                <input
                  type="radio"
                  name="size"
                  value={s}
                  checked={active}
                  onChange={() => setSize(s)}
                  className="sr-only"
                  aria-label={`${s}${st === 0 ? " (дууссан)" : ""}`}
                />
                {s}
              </label>
            );
          })}
        </div>
        <p
          aria-live="polite"
          className={cn(
            "mt-4 flex items-center gap-2 text-sm",
            status.tone === "ok" && "text-tone-ok",
            status.tone === "low" && "text-tone-warn",
            status.tone === "out" && "text-tone-error-line",
            status.tone === "muted" && "text-cloud/60",
          )}
        >
          <span aria-hidden>
            {status.tone === "ok"
              ? "●"
              : status.tone === "low"
                ? "▲"
                : status.tone === "out"
                  ? "■"
                  : "○"}
          </span>
          {status.text}
        </p>
      </fieldset>

      <form ref={formRef} action={formAction} className="space-y-3">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="color" value={color} />
        <input type="hidden" name="size" value={size ?? ""} />
        <input type="hidden" name="qty" value={safeQty} />
        <div className="flex gap-3">
          {/* Тоо ширхэг */}
          <div
            className="flex h-14 shrink-0 items-center border border-border"
            role="group"
            aria-label="Тоо ширхэг"
          >
            <button
              type="button"
              onClick={() => setQty(Math.max(1, safeQty - 1))}
              disabled={safeQty <= 1}
              className="flex h-full w-11 items-center justify-center text-lg text-cloud transition-colors hover:text-snow disabled:opacity-30"
              aria-label="Нэгээр хасах"
            >
              −
            </button>
            <output
              aria-live="polite"
              className="w-8 text-center text-sm font-semibold text-snow tabular-nums"
            >
              {safeQty}
            </output>
            <button
              type="button"
              onClick={() => setQty(Math.min(maxQty, safeQty + 1))}
              disabled={safeQty >= maxQty}
              className="flex h-full w-11 items-center justify-center text-lg text-cloud transition-colors hover:text-snow disabled:opacity-30"
              aria-label="Нэгээр нэмэх"
            >
              +
            </button>
          </div>
          <button
            type="submit"
            disabled={!canAdd || pending}
            className="relative flex h-14 flex-1 items-center justify-center overflow-hidden bg-ember text-base font-semibold text-night transition-colors hover:bg-ember-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending
              ? "Нэмж байна…"
              : size === null
                ? "Хэмжээгээ сонгоно уу"
                : (current ?? 0) === 0
                  ? "Дууссан"
                  : "Сагсанд нэмэх"}
          </button>
        </div>

        <div aria-live="polite" className="min-h-6">
          {state.status === "added" && (
            <p
              key={state.at}
              className="cart-toast flex flex-wrap items-center justify-between gap-2 border border-ember/40 bg-ember/10 px-4 py-3 text-sm text-snow"
            >
              <span>{state.message}</span>
              <Link
                href="/cart"
                className="font-semibold text-ember hover:text-snow"
              >
                Сагс үзэх ({state.count}) →
              </Link>
            </p>
          )}
          {state.status === "error" && (
            <p
              key={state.at}
              className="cart-toast border border-tone-error-line/40 bg-tone-error-line/10 px-4 py-3 text-sm text-tone-error"
            >
              {state.message}
            </p>
          )}
        </div>
      </form>

      <div
        inert={!showBar}
        className={cn(
          "fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t border-border bg-night/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md transition duration-300 ease-out-soft lg:hidden",
          showBar ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
        )}
      >
        <p className="min-w-0 text-xs text-cloud/70">
          <span className="block font-heading text-lg font-bold text-snow tabular-nums">
            {formatMNT(price * safeQty)}
          </span>
          <span className="block truncate">
            {color}
            {size && ` · ${size}`}
            {safeQty > 1 && ` · ${safeQty} ш`}
          </span>
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (canAdd) formRef.current?.requestSubmit();
            // Нэмсний дараах мэдэгдэл, эсвэл хэмжээ сонгох хэсгийг харуулна
            (canAdd ? formRef : rootRef).current?.scrollIntoView({
              block: canAdd ? "center" : "start",
            });
          }}
          className="h-12 shrink-0 bg-ember px-5 text-sm font-semibold text-night hover:bg-ember-strong disabled:opacity-60"
        >
          {pending ? "Нэмж байна…" : canAdd ? "Сагсанд нэмэх" : "Хэмжээ сонгох"}
        </button>
      </div>
    </div>
  );
}
