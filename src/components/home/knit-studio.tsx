"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { Knit } from "@/lib/fx/knit";
import { cn } from "@/lib/utils";

export type YarnColor = { name: string; hex: string; count: number };

/**
 * "Өнгөө нэх": утасны өнгө сонгоход алхан хээтэй сүлжмэл доороос дээш дахин нэхэгдэнэ.
 * Дээгүүр нь чирж өөрийн хээгээ хатгаж болно. Хөдөлгөөн багасгах горимд шууд зурна.
 */
export function KnitStudio({ colors }: { colors: YarnColor[] }) {
  const initial = Math.max(
    0,
    colors.findIndex((c) => c.name === "Улбар"),
  );
  const [picked, setPicked] = useState(initial);
  const [sewn, setSewn] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const knitRef = useRef<Knit | null>(null);
  const hexRef = useRef(colors[initial].hex);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const color = colors[picked];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let ro: ResizeObserver | null = null;

    // Код, зураглал зөвхөн хэсэг ойртож ирэхэд ачаалагдана
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void import("@/lib/fx/knit").then(({ Knit }) => {
          if (cancelled) return;
          const still = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          const knit = new Knit(canvas, hexRef.current, still);
          knitRef.current = knit;
          let width = 0;
          let height = 0;
          ro = new ResizeObserver(([r]) => {
            const { width: w, height: h } = r.contentRect;
            if (Math.abs(w - width) < 1 && Math.abs(h - height) < 1) return;
            const first = width === 0;
            width = w;
            height = h;
            knit.resize(w, h);
            setSewn(false);
            if (first) knit.knit();
          });
          ro.observe(canvas);
        });
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(canvas);
    return () => {
      cancelled = true;
      io.disconnect();
      ro?.disconnect();
      knitRef.current?.destroy();
      knitRef.current = null;
    };
  }, []);

  const pick = (i: number) => {
    setPicked(i);
    hexRef.current = colors[i].hex;
    knitRef.current?.setColor(colors[i].hex);
  };

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
      w: r.width,
      h: r.height,
    };
  };

  /** Хурдан чирэхэд алгасахгүйн тулд хоёр цэгийн хооронд бүх гогцоог хатгана */
  const sewTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = at(e);
    const from = lastRef.current ?? p;
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot((p.x - from.x) * p.w, (p.y - from.y) * p.h) / 5),
    );
    let any = false;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (
        knitRef.current?.sew(
          from.x + (p.x - from.x) * t,
          from.y + (p.y - from.y) * t,
        )
      )
        any = true;
    }
    lastRef.current = p;
    if (any) setSewn(true);
  };
  const release = () => {
    lastRef.current = null;
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.45fr] lg:items-center lg:gap-16">
      <div>
        <h2
          id="knit-title"
          className="reveal font-heading font-sharp text-display-lg font-bold text-snow"
        >
          Өнгөө нэх<span className="text-ember">.</span>
        </h2>
        <p className="reveal mt-6 max-w-sm leading-relaxed text-cloud/80">
          Утасны өнгөө сонго. Алхан хээтэй сүлжмэл нүдэн дээр тань нэхэгдэнэ.
          Дээгүүр нь чирээд өөрийн хээгээ хатгаарай.
        </p>

        <fieldset className="mt-10">
          <legend className="mb-4 text-sm text-cloud/70">
            Утас: <span className="font-semibold text-snow">{color.name}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c, i) => (
              <label
                key={c.name}
                title={c.name}
                className={cn(
                  "relative size-12 cursor-pointer border-2 p-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember",
                  i === picked
                    ? "border-snow"
                    : "border-transparent hover:border-cloud/40",
                )}
              >
                <input
                  type="radio"
                  name="yarn"
                  value={c.name}
                  checked={i === picked}
                  onChange={() => pick(i)}
                  aria-label={c.name}
                  className="sr-only"
                />
                <span
                  className="block size-full border border-cloud/25"
                  style={{ backgroundColor: c.hex }}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <Link
          href={`/shop?color=${encodeURIComponent(color.name)}`}
          className={cn(buttonVariants(), "mt-10")}
        >
          Энэ өнгөөр {color.count} бараа <span aria-hidden>→</span>
        </Link>
      </div>

      <div className="relative -mx-5 md:mx-0">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${color.name} өнгийн, алхан хээтэй сүлжмэл`}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            sewTo(e);
          }}
          onPointerMove={(e) => lastRef.current && sewTo(e)}
          onPointerUp={release}
          onPointerCancel={release}
          className="block aspect-[5/4] w-full cursor-crosshair touch-pan-y bg-night-2 select-none lg:aspect-[4/3]"
        />
        {sewn && (
          <button
            type="button"
            onClick={() => {
              knitRef.current?.unpick();
              setSewn(false);
            }}
            className="theme-dark absolute right-3 bottom-3 h-11 bg-night/80 px-4 text-sm font-semibold text-snow backdrop-blur-sm hover:bg-night"
          >
            Хээгээ задлах
          </button>
        )}
      </div>
    </div>
  );
}
