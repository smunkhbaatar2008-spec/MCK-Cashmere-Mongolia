"use client";

import { useRef } from "react";

import { SIZE_ORDER } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

import { fieldCls } from "./product-form-style";

export type Color = { key: string; name: string; hex: string };
/** base — маягт нээхэд байсан үлдэгдэл (сервер зөвхөн зөрүүг нэмнэ) */
export type Cell = { stock: number; base: number };

const ONE_SIZE = "Нэг хэмжээ";

/** Өнгө × хэмжээний үлдэгдлийн хүснэгт. */
export function VariantFields({
  colors,
  onColors,
  sizes,
  onSizes,
  cells,
  onCells,
  knownColors,
  children,
}: {
  colors: Color[];
  onColors: (next: Color[]) => void;
  sizes: string[];
  onSizes: (next: string[]) => void;
  cells: Record<string, Cell>;
  onCells: (next: Record<string, Cell>) => void;
  knownColors: { name: string; hex: string }[];
  children?: React.ReactNode;
}) {
  const nextKey = useRef(0);
  const ordered = SIZE_ORDER.filter((s) => sizes.includes(s));
  const cell = (c: Color, s: string): Cell =>
    cells[`${c.key}|${s}`] ?? { stock: 0, base: 0 };
  const total = colors.reduce(
    (sum, c) => sum + ordered.reduce((n, s) => n + cell(c, s).stock, 0),
    0,
  );

  const add = (name: string, hex: string) =>
    onColors([...colors, { key: `new-${nextKey.current++}`, name, hex }]);
  const patch = (key: string, p: Partial<Color>) =>
    onColors(colors.map((c) => (c.key === key ? { ...c, ...p } : c)));
  const toggleSize = (s: string) => {
    if (sizes.includes(s)) onSizes(sizes.filter((x) => x !== s));
    // "Нэг хэмжээ" нь бусад хэмжээтэй хамт байж болохгүй
    else
      onSizes(
        s === ONE_SIZE ? [s] : [...sizes.filter((x) => x !== ONE_SIZE), s],
      );
  };

  return (
    <section aria-labelledby="var-title">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="var-title"
          className="font-heading text-xl font-semibold text-card-foreground"
        >
          Өнгө, хэмжээ, үлдэгдэл
        </h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          Нийт {total} ширхэг
        </p>
      </div>

      <div role="group" aria-label="Хэмжээ" className="flex flex-wrap gap-2">
        {SIZE_ORDER.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sizes.includes(s)}
            onClick={() => toggleSize(s)}
            className={cn(
              "h-11 min-w-11 border px-3 text-sm transition-colors",
              sizes.includes(s)
                ? "border-foreground bg-foreground font-semibold text-background"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      <ul className="mt-5 space-y-3">
        {colors.map((c) => (
          <li key={c.key} className="border border-border bg-card p-3">
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={c.hex}
                aria-label={`${c.name || "Шинэ өнгө"} — өнгөний код`}
                onChange={(e) => patch(c.key, { hex: e.target.value })}
                className="size-11 shrink-0 cursor-pointer border border-input bg-transparent p-1"
              />
              <input
                value={c.name}
                maxLength={40}
                placeholder="Өнгөний нэр"
                aria-label="Өнгөний нэр"
                onChange={(e) => patch(c.key, { name: e.target.value })}
                className={cn(fieldCls, "h-11 min-w-0 flex-1")}
              />
              <button
                type="button"
                onClick={() => onColors(colors.filter((x) => x.key !== c.key))}
                aria-label={`${c.name || "Өнгө"} хасах`}
                className="size-11 shrink-0 text-tone-error hover:bg-muted"
              >
                ×
              </button>
            </div>
            {ordered.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {ordered.map((s) => (
                  <label key={s} className="text-xs text-muted-foreground">
                    {s}
                    <input
                      inputMode="numeric"
                      value={cell(c, s).stock}
                      aria-label={`${c.name || "Өнгө"}, ${s} — үлдэгдэл`}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const stock = Number(
                          e.target.value.replace(/\D/g, "").slice(0, 5),
                        );
                        onCells({
                          ...cells,
                          [`${c.key}|${s}`]: { stock, base: cell(c, s).base },
                        });
                      }}
                      className={cn(
                        fieldCls,
                        "mt-1 h-11 text-center tabular-nums",
                      )}
                    />
                  </label>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {colors.length > 0 && ordered.length === 0 && (
        <p className="mt-3 text-sm text-tone-warn">
          Үлдэгдэл бичихийн тулд дээрээс хэмжээ сонгоно уу.
        </p>
      )}
      {children}

      <div className="mt-4 flex flex-wrap gap-2">
        {knownColors
          .filter((k) => !colors.some((c) => c.name === k.name))
          .map((k) => (
            <button
              key={k.name}
              type="button"
              onClick={() => add(k.name, k.hex)}
              className="flex h-11 items-center gap-2 border border-border px-3 text-sm text-muted-foreground hover:border-foreground hover:text-foreground"
            >
              <span
                aria-hidden
                className="size-4 rounded-full border border-cloud/25"
                style={{ backgroundColor: k.hex }}
              />
              + {k.name}
            </button>
          ))}
        <button
          type="button"
          onClick={() => add("", "#8a6e55")}
          className="h-11 border border-dashed border-input px-3 text-sm hover:border-ember"
        >
          + Өөр өнгө
        </button>
      </div>
    </section>
  );
}
