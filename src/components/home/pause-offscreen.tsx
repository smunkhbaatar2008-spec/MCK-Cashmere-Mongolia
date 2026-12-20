"use client";

import { useEffect, useRef } from "react";

/**
 * Хүүхдийн элемент дэлгэцээс гарахад `is-paused` класс нэмж CSS хөдөлгөөнийг зогсооно
 * (утасны батарей, процессор хэмнэнэ). Буцаж харагдахад үргэлжилнэ.
 */
export function PauseOffscreen({ className, children, ...rest }: React.ComponentProps<"section">) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => el.classList.toggle("is-paused", !entry.isIntersecting), {
      rootMargin: "100px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className={className} {...rest}>
      {children}
    </section>
  );
}
