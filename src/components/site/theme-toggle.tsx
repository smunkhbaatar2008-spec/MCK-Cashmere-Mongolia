"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

/*
 * Өдөр / шөнийн горим. Сонголтыг localStorage-д хадгална.
 * Хуудас ачаалахад root layout-ын жижиг script горимыг будахаас ӨМНӨ тавьдаг
 * тул анивчихгүй. Анхдагч — бараан (брэндийн үндсэн төрх).
 */
export const THEME_KEY = "mck-theme";
type Theme = "dark" | "light";

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function getTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function applyTheme(next: Theme) {
  const html = document.documentElement;
  if (next === "light") html.dataset.theme = "light";
  else delete html.dataset.theme;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* хувийн горимд localStorage хаалттай байж болно */
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", next === "light" ? "#f2f0eb" : "#1c1a18");
  listeners.forEach((l) => l());
}

export function ThemeToggle({
  className,
  withLabel = false,
}: {
  className?: string;
  withLabel?: boolean;
}) {
  // Сервер дээр үргэлж "dark" — hydration-ы дараа жинхэнэ утга руу шилжинэ
  const theme = useSyncExternalStore(
    subscribe,
    getTheme,
    () => "dark" as Theme,
  );
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? "Өдрийн горим" : "Шөнийн горим";

  const toggle = () => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!reduce && "startViewTransition" in document) {
      document.startViewTransition(() => applyTheme(next));
    } else {
      applyTheme(next);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${label} руу шилжих`}
      title={label}
      className={cn(
        "group flex h-11 items-center gap-2.5 text-sm",
        withLabel ? "px-0" : "w-11 justify-center",
        className,
      )}
    >
      <span aria-hidden className="relative block size-[18px]">
        <SunIcon
          className={cn(
            "absolute inset-0 size-[18px] transition duration-500 ease-out-soft",
            theme === "dark"
              ? "scale-100 rotate-0 opacity-100"
              : "scale-50 -rotate-90 opacity-0",
          )}
        />
        <MoonIcon
          className={cn(
            "absolute inset-0 size-[18px] transition duration-500 ease-out-soft",
            theme === "light"
              ? "scale-100 rotate-0 opacity-100"
              : "scale-50 rotate-90 opacity-0",
          )}
        />
      </span>
      {withLabel && <span>{label}</span>}
    </button>
  );
}
