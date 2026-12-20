"use client";

import { MAX_IMAGES, type ProductImageInput } from "@/lib/products/schema";
import { cn } from "@/lib/utils";

const toolCls = "h-11 hover:bg-muted disabled:opacity-25";

/** Зураг оруулах, дарааллыг солих, хасах. Эхнийх нь нүүр зураг. */
export function ImageFields({
  images,
  onChange,
  uploading,
  onUpload,
  children,
}: {
  images: ProductImageInput[];
  onChange: (next: ProductImageInput[]) => void;
  /** Үлдсэн файлын тоо */
  uploading: number;
  onUpload: (files: File[]) => void;
  children?: React.ReactNode;
}) {
  const swap = (a: number, b: number) => {
    const next = [...images];
    [next[a], next[b]] = [next[b], next[a]];
    onChange(next);
  };

  return (
    <section aria-labelledby="img-title">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="img-title"
          className="font-heading text-xl font-semibold text-card-foreground"
        >
          Зураг
        </h2>
        <p className="text-xs text-muted-foreground">
          Эхнийх нь нүүр зураг. Босоо 3:4 зураг хамгийн тохиромжтой.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {images.map((img, i) => (
          <li key={img.lg} className="border border-border bg-card">
            <div className="relative aspect-[3/4] overflow-hidden bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- бэлэн хэмжээ */}
              <img
                src={img.sm}
                alt={img.alt || `Зураг ${i + 1}`}
                className="size-full object-cover"
              />
              {i === 0 && (
                <span className="absolute top-2 left-2 bg-ember px-2 py-1 text-[11px] font-semibold text-night">
                  Нүүр
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 text-sm">
              <button
                type="button"
                disabled={i === 0}
                onClick={() => swap(i, i - 1)}
                aria-label={`${i + 1}-р зургийг урагшлуулах`}
                className={toolCls}
              >
                ←
              </button>
              <button
                type="button"
                disabled={i === images.length - 1}
                onClick={() => swap(i, i + 1)}
                aria-label={`${i + 1}-р зургийг хойшлуулах`}
                className={toolCls}
              >
                →
              </button>
              <button
                type="button"
                onClick={() => onChange(images.filter((_, k) => k !== i))}
                aria-label={`${i + 1}-р зургийг хасах`}
                className={cn(toolCls, "text-tone-error")}
              >
                ×
              </button>
            </div>
          </li>
        ))}
        {images.length < MAX_IMAGES && (
          <li>
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onUpload([...e.dataTransfer.files]);
              }}
              className={cn(
                "flex aspect-[3/4] w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-input p-4 text-center text-sm text-muted-foreground transition-colors hover:border-ember hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ember",
                uploading > 0 && "cursor-wait",
              )}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading > 0}
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = "";
                  onUpload(files);
                }}
                className="sr-only"
              />
              <span aria-hidden className="text-2xl text-ember">
                +
              </span>
              <span aria-live="polite">
                {uploading > 0 ? `Оруулж байна… (${uploading})` : "Зураг нэмэх"}
              </span>
            </label>
          </li>
        )}
      </ul>
      {children}
    </section>
  );
}
