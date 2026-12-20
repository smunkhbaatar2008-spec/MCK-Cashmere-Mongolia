"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";

import { ResponsiveImage } from "@/components/responsive-image";
import type { ImageAsset } from "@/content/images";
import { cn } from "@/lib/utils";

/**
 * Барааны зургийн цомог. Утсан дээр хажуу тийш гүйлгэнэ, desktop-д тор.
 * Зураг дээр дарвал бүтэн дэлгэцээр нээгдэж, дахин дарвал томорно.
 */
export function ProductGallery({
  slug,
  name,
  images,
}: {
  slug: string;
  name: string;
  images: ImageAsset[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const open = (i: number) => {
    setActive(i);
    dialogRef.current?.showModal();
  };
  // Хаах хөдөлгөөнгүй: dialog-ийн өөрийн close үйл явдал төлөвийг цэвэрлэнэ (Esc ч мөн адил)
  const close = () => dialogRef.current?.close();

  return (
    <section aria-label="Зургууд" className="-mx-5 min-w-0 md:mx-0">
      <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible md:px-0">
        {images.map((img, i) => {
          // Сондгой тоотой бол эхний зураг бүтэн өргөнөөр — хоосон зай үлдэхгүй
          const wide = i === 0 && images.length % 2 === 1;
          const frame = (
            <div
              className={cn(
                "overflow-hidden bg-night-2",
                wide ? "aspect-[4/5]" : "aspect-[3/4]",
              )}
            >
              <ResponsiveImage
                image={img}
                priority={i === 0}
                sizes={
                  wide
                    ? "(min-width: 1024px) 55vw, 86vw"
                    : "(min-width: 1024px) 27vw, 86vw"
                }
                alt={i === 0 ? name : `${name} — зураг ${i + 1}`}
                className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]"
              />
            </div>
          );
          return (
            <li
              key={img.src.md + i}
              className={cn(
                "w-[86vw] shrink-0 snap-center md:w-auto",
                wide && "md:col-span-2",
              )}
            >
              <button
                type="button"
                onClick={() => open(i)}
                aria-label={`${name} — ${i + 1}-р зургийг томруулж харах`}
                className="group relative block w-full cursor-zoom-in"
              >
                {i === 0 ? (
                  <ViewTransition
                    name={`product-${slug}`}
                    share="morph"
                    default="none"
                  >
                    {frame}
                  </ViewTransition>
                ) : (
                  frame
                )}
                <span
                  aria-hidden
                  className="theme-dark absolute right-3 bottom-3 flex size-10 items-center justify-center bg-night/55 text-lg text-snow backdrop-blur-sm"
                >
                  +
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {images.length > 1 && (
        <p className="mt-3 px-5 text-xs text-cloud/60 md:hidden">
          ← Гүйлгэж бусад зургийг үзнэ үү
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`${name} — зургууд`}
        onClose={() => setActive(null)}
        className="lightbox theme-dark m-0 h-dvh max-h-none w-screen max-w-none bg-night p-0 text-snow"
      >
        {active !== null && (
          <Viewer
            key={active}
            images={images}
            index={active}
            name={name}
            onIndex={setActive}
            onClose={close}
          />
        )}
      </dialog>
    </section>
  );
}

function Viewer({
  images,
  index,
  name,
  onIndex,
  onClose,
}: {
  images: ImageAsset[];
  index: number;
  name: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const many = images.length > 1;
  const go = useCallback(
    (d: number) => onIndex((index + d + images.length) % images.length),
    [images.length, index, onIndex],
  );

  useEffect(() => {
    if (!many) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many]);

  /** Томорсон үед заагч байгаа хэсгийг харуулна */
  const aim = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!imgRef.current) return;
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    imgRef.current.style.transformOrigin = `${x}% ${y}%`;
  };

  const img = images[index];
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between px-5 text-sm md:px-12">
        <p className="min-w-0 truncate">
          {name}
          <span className="ml-3 text-cloud/60 tabular-nums">
            {index + 1} / {images.length}
          </span>
        </p>
        <button
          type="button"
          onClick={onClose}
          className="h-11 shrink-0 px-2 hover:text-ember"
        >
          Хаах
        </button>
      </div>
      <button
        type="button"
        onClick={(e) => {
          if (e.detail) aim(e);
          setZoomed((z) => !z);
        }}
        onPointerMove={(e) => zoomed && aim(e)}
        aria-label={zoomed ? "Жижигрүүлэх" : "Томруулах"}
        aria-pressed={zoomed}
        className={cn(
          "min-h-0 flex-1 touch-none overflow-hidden outline-offset-[-3px]",
          zoomed ? "cursor-zoom-out" : "cursor-zoom-in",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- бэлэн том хэмжээ */}
        <img
          ref={imgRef}
          src={img.src.lg}
          width={img.width}
          height={img.height}
          alt={img.alt}
          draggable={false}
          className={cn(
            "size-full object-contain transition-transform duration-500 ease-out-soft",
            zoomed && "scale-[2.4]",
          )}
        />
      </button>
      {many && (
        <div className="flex h-16 shrink-0 items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Өмнөх зураг"
            className="size-11 hover:text-ember"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Дараагийн зураг"
            className="size-11 hover:text-ember"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
