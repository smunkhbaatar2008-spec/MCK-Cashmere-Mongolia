"use client";

import { useEffect, useRef } from "react";

/**
 * "Splash cursor" — хулганы араас говийн өнгөт шингэн цацарч урсана.
 * Зөвхөн хулганатай төхөөрөмжид, "хөдөлгөөн багасгах" горимгүй үед;
 * физикийн код (src/lib/fx/fluid.ts) хэрэгтэй үед л ачаалагдана.
 */
export function SplashCursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let stop: (() => void) | null = null;
    let cancelled = false;
    import("@/lib/fx/fluid").then(({ startFluid }) => {
      if (!cancelled) stop = startFluid(canvas);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="splash-canvas pointer-events-none fixed inset-0 z-[100] size-full mix-blend-screen"
    />
  );
}
