"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import {
  saveProductAction,
  uploadImageAction,
} from "@/app/admin/(panel)/products/actions";
import { Button } from "@/components/ui/button";
import { formatMNT } from "@/lib/format";
import {
  MAX_IMAGES,
  NEW_CATEGORY,
  PRODUCT_STATUS,
  PRODUCT_STATUSES,
  type ProductFormField,
  type ProductImageInput,
  type ProductInput,
  type ProductStatusId,
} from "@/lib/products/schema";
import { cn } from "@/lib/utils";

import { ImageFields } from "./product-form-images";
import { type Cell, type Color, VariantFields } from "./product-form-variants";
import { fieldCls } from "./product-form-style";

type Initial = Omit<ProductInput, "newCategory" | "variants"> & {
  variants: {
    colorName: string;
    colorHex: string;
    size: string;
    stock: number;
  }[];
};

/** Утасны том зургийг хөтөч дээр жижигрүүлнэ — хурдан илгээгдэж, серверийн хязгаарт багтана. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2000 / bmp.width, 3000 / bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  const ctx = canvas.getContext("2d")!;
  // Тунгалаг PNG хар болохоос сэргийлнэ
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((ok, no) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : no(new Error("toBlob"))),
      "image/jpeg",
      0.9,
    ),
  );
}

/** Бараа нэмэх, засах маягт. */
export function ProductForm({
  id,
  initial,
  categories,
  knownColors,
}: {
  id: string | null;
  initial: Initial | null;
  categories: { slug: string; name: string }[];
  knownColors: { name: string; hex: string }[];
}) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [errors, setErrors] = useState<
    Partial<Record<ProductFormField, string>>
  >({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const [text, setText] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    composition: initial?.composition ?? "",
    care: initial?.care ?? "",
  });
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [category, setCategory] = useState(
    initial?.category ?? categories[0]?.slug ?? NEW_CATEGORY,
  );
  const [newCategory, setNewCategory] = useState("");
  const [status, setStatus] = useState<ProductStatusId>(
    initial?.status ?? "DRAFT",
  );
  const [isNew, setIsNew] = useState(initial?.isNew ?? true);
  const [images, setImages] = useState<ProductImageInput[]>(
    initial?.images ?? [],
  );
  const [uploading, setUploading] = useState(0);

  // Өнгө × хэмжээ. Нүдний түлхүүр нь өнгөний тогтмол key тул нэр солиход үлдэгдэл алга болохгүй.
  const [colors, setColors] = useState<Color[]>(() => {
    const seen = new Map<string, string>();
    for (const v of initial?.variants ?? [])
      if (!seen.has(v.colorName)) seen.set(v.colorName, v.colorHex);
    return [...seen].map(([name, hex]) => ({ key: name, name, hex }));
  });
  const [sizes, setSizes] = useState<string[]>(() => [
    ...new Set(initial?.variants.map((v) => v.size)),
  ]);
  const [cells, setCells] = useState<Record<string, Cell>>(() =>
    Object.fromEntries(
      (initial?.variants ?? []).map((v) => [
        `${v.colorName}|${v.size}`,
        { stock: v.stock, base: v.stock },
      ]),
    ),
  );
  const busy = useRef(false);

  const upload = async (files: File[]) => {
    if (busy.current || files.length === 0) return;
    busy.current = true;
    const room = MAX_IMAGES - images.length;
    const batch = files.slice(0, room);
    setErrors((e) => ({
      ...e,
      images:
        files.length > room
          ? `Нэг бараанд ${MAX_IMAGES}-аас ихгүй зураг.`
          : undefined,
    }));
    setUploading(batch.length);
    // Нэг нэгээр нь — удаан сүлжээ, санах ойд хөнгөн
    for (const file of batch) {
      let error = "";
      try {
        const body = new FormData();
        body.set("file", await shrink(file), "image.jpg");
        const r = await uploadImageAction(body);
        if (r.ok) setImages((list) => [...list, r.image]);
        else error = r.error;
      } catch {
        error = "Энэ зургийг уншиж чадсангүй. JPG эсвэл PNG оруулна уу.";
      }
      if (error) setErrors((e) => ({ ...e, images: `${file.name}: ${error}` }));
      setUploading((n) => n - 1);
    }
    busy.current = false;
  };

  const save = () => {
    const payload: ProductInput = {
      ...text,
      price: Number(price || 0),
      category,
      newCategory,
      status,
      isNew,
      images: images.map((i) => ({ ...i, alt: i.alt || text.name.trim() })),
      variants: colors.flatMap((c) =>
        sizes.map((size) => ({
          colorName: c.name.trim(),
          colorHex: c.hex,
          size,
          ...(cells[`${c.key}|${size}`] ?? { stock: 0, base: 0 }),
        })),
      ),
    };
    startSaving(async () => {
      try {
        const r = await saveProductAction(id, payload);
        if (!r.ok) {
          setErrors(r.fieldErrors ?? {});
          setMessage({ ok: false, text: r.error });
          return;
        }
        setErrors({});
        if (!id) {
          router.push("/admin/products");
          return;
        }
        // Дараагийн хадгалалтын зөрүү эндээс тооцогдоно
        setCells((all) =>
          Object.fromEntries(
            Object.entries(all).map(([k, c]) => [
              k,
              { stock: c.stock, base: c.stock },
            ]),
          ),
        );
        setMessage({ ok: true, text: "Хадгалагдлаа. Дэлгүүр шинэчлэгдсэн." });
      } catch {
        setMessage({ ok: false, text: "Холболт тасарлаа. Дахин оролдоно уу." });
      }
    });
  };

  const error = (f: ProductFormField) =>
    errors[f] && (
      <p id={`e-${f}`} className="mt-2 text-sm text-tone-error">
        {errors[f]}
      </p>
    );
  const aria = (f: ProductFormField) => ({
    "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": errors[f] ? `e-${f}` : undefined,
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onChange={(e) => {
        setMessage(null);
        // Засаж эхэлмэгц тухайн талбарын алдааг арилгана
        const field = (e.target as HTMLElement).id as ProductFormField;
        if (errors[field]) setErrors({ ...errors, [field]: undefined });
      }}
      className="grid gap-12 pb-24 lg:grid-cols-[1fr_20rem] lg:gap-16 lg:pb-0"
    >
      <div className="min-w-0 space-y-12">
        <section
          aria-label="Үндсэн мэдээлэл"
          className="grid gap-5 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <label htmlFor="name" className="mb-2 block text-sm">
              Барааны нэр
            </label>
            <input
              id="name"
              value={text.name}
              maxLength={120}
              onChange={(e) => setText({ ...text, name: e.target.value })}
              {...aria("name")}
              className={cn(fieldCls, "h-12")}
            />
            {error("name")}
          </div>
          <div>
            <label
              htmlFor="price"
              className="mb-2 flex justify-between text-sm"
            >
              Үнэ (₮)
              <span className="text-muted-foreground tabular-nums">
                {price && formatMNT(Number(price))}
              </span>
            </label>
            <input
              id="price"
              inputMode="numeric"
              value={price}
              onChange={(e) =>
                setPrice(e.target.value.replace(/\D/g, "").slice(0, 9))
              }
              {...aria("price")}
              className={cn(fieldCls, "h-12 tabular-nums")}
            />
            {error("price")}
          </div>
          <div>
            <label htmlFor="category" className="mb-2 block text-sm">
              Ангилал
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              {...aria("category")}
              className={cn(fieldCls, "h-12")}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
              <option value={NEW_CATEGORY}>+ Шинэ ангилал…</option>
            </select>
            {category === NEW_CATEGORY && (
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                maxLength={60}
                aria-label="Шинэ ангиллын нэр"
                placeholder="Шинэ ангиллын нэр"
                className={cn(fieldCls, "mt-2 h-12")}
              />
            )}
            {error("category")}
          </div>
        </section>

        <ImageFields
          images={images}
          onChange={setImages}
          uploading={uploading}
          onUpload={upload}
        >
          {error("images")}
        </ImageFields>

        <VariantFields
          colors={colors}
          onColors={(next) => {
            setColors(next);
            setErrors((e) => ({ ...e, variants: undefined }));
          }}
          sizes={sizes}
          onSizes={setSizes}
          cells={cells}
          onCells={setCells}
          knownColors={knownColors}
        >
          {error("variants")}
        </VariantFields>

        <section aria-label="Тайлбар" className="space-y-5">
          {(
            [
              ["description", "Тайлбар", 5, 4000],
              ["composition", "Найрлага", 2, 1000],
              ["care", "Арчилгаа", 3, 1000],
            ] as const
          ).map(([key, label, rows, max]) => (
            <div key={key}>
              <label htmlFor={key} className="mb-2 block text-sm">
                {label}
              </label>
              <textarea
                id={key}
                rows={rows}
                maxLength={max}
                value={text[key]}
                onChange={(e) => setText({ ...text, [key]: e.target.value })}
                {...aria(key)}
                className={cn(fieldCls, "py-3")}
              />
              {error(key)}
            </div>
          ))}
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
        <fieldset className="border border-border bg-card">
          <legend className="sr-only">Төлөв</legend>
          {PRODUCT_STATUSES.map((s) => (
            <label
              key={s}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 border-b border-border px-4 py-3 last:border-b-0",
                s === status && "bg-muted",
              )}
            >
              <input
                type="radio"
                name="status"
                value={s}
                checked={s === status}
                onChange={() => setStatus(s)}
                className="size-4 accent-[var(--color-ember)]"
              />
              <span className="text-sm">
                <span className="block font-semibold text-card-foreground">
                  {PRODUCT_STATUS[s].label}
                </span>
                <span className="text-xs text-muted-foreground">
                  {PRODUCT_STATUS[s].hint}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={isNew}
            onChange={(e) => setIsNew(e.target.checked)}
            className="size-4 accent-[var(--color-ember)]"
          />
          «Шинэ» тэмдэгтэй харуулах
        </label>
        {/* Утсан дээр доод талд тогтмол */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <p
            role="status"
            className={cn(
              "mb-2 text-sm empty:hidden",
              message?.ok ? "text-tone-ok" : "text-tone-error",
            )}
          >
            {message?.text}
          </p>
          <Button
            type="submit"
            disabled={saving || uploading > 0}
            className="w-full"
          >
            {saving
              ? "Хадгалж байна…"
              : uploading > 0
                ? "Зураг оруулж байна…"
                : "Хадгалах"}
          </Button>
        </div>
      </aside>
    </form>
  );
}
