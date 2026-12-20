"use client";

import { useEffect } from "react";

/** Нэг дор дэлгэцэнд орж ирсэн элементүүдийн хоорондын саатал (мс). */
const STAGGER = 70;
const MAX_STAGGER = 6;
const RISE = "cubic-bezier(0.16, 1, 0.3, 1)";
const CURTAIN = "cubic-bezier(0.77, 0, 0.18, 1)";

/**
 * `.reveal` (доороос дээш гарч ирнэ) ба `.reveal-media` (хөшиг доороос дээш нээгдэнэ)
 * элементүүдийг дэлгэцэнд орж ирэхэд хөдөлгөнө.
 *
 * - Элементийн attribute/class-д огт хүрэхгүй (Web Animations API) — React-ийн
 *   hydration-тай зөрчилдөхгүй.
 * - html-д `.reveal-ready` нэмэгдсэний дараа л CSS элементүүдийг нууна — JS-гүй бол бүгд харагдана.
 * - Анх дэлгэц дээр байгаа элементүүд шууд харагдана; шинээр орж ирснийг MutationObserver олно.
 * - "Хөдөлгөөн багасгах" горимд юу ч нуугдахгүй, хөдлөхгүй.
 */
export function RevealObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const seen = new WeakSet<Element>();

    const show = (el: HTMLElement, delay: number, instant: boolean) => {
      const base = { delay, fill: "forwards" as const };
      if (el.classList.contains("reveal")) {
        el.animate(
          [
            { opacity: 0, transform: "translate3d(0, 3rem, 0)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)" },
          ],
          { ...base, duration: instant ? 0 : 800, easing: RISE },
        );
      }
      if (el.classList.contains("reveal-media")) {
        const d = instant ? 0 : 950;
        el.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }], {
          ...base,
          duration: d,
          easing: CURTAIN,
          pseudoElement: "::after",
        });
        el.animate(
          [
            { transform: "translate3d(0, 0, 0)", opacity: 1 },
            { transform: "translate3d(0, -100%, 0)", opacity: 1, offset: 0.82 },
            { transform: "translate3d(0, -100%, 0)", opacity: 0 },
          ],
          {
            ...base,
            duration: instant ? 0 : 1150,
            easing: CURTAIN,
            pseudoElement: "::before",
          },
        );
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target as HTMLElement)
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
              ? -1
              : 1,
          )
          .forEach((el, i) => {
            io.unobserve(el);
            show(el, Math.min(i, MAX_STAGGER) * STAGGER, false);
          });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0 },
    );

    const scan = (initial: boolean) => {
      document
        .querySelectorAll<HTMLElement>(".reveal, .reveal-media")
        .forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          if (initial) {
            const r = el.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) {
              show(el, 0, true);
              return;
            }
          }
          io.observe(el);
        });
    };

    scan(true);
    html.classList.add("reveal-ready");

    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan(false);
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      html.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
