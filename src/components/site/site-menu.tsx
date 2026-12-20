"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { contact, SAMPLE, social } from "@/content/site";
import { cn } from "@/lib/utils";

import { ThemeToggle } from "./theme-toggle";

export type MenuCategory = { slug: string; name: string; productCount: number };

const MAIN_LINKS = [
  { href: "/", label: "Нүүр", hint: "Эхлэл" },
  { href: "/shop", label: "Дэлгүүр", hint: "Бүх бараа" },
  { href: "/story", label: "Түүх", hint: "Брэндийн тухай" },
  { href: "/contact", label: "Холбоо барих", hint: "Асуулт, хаяг" },
  { href: "/saved", label: "Хадгалсан", hint: "Таалагдсан бараа" },
  { href: "/cart", label: "Сагс", hint: "Сонгосон бараа" },
  { href: "/account", label: "Профайл", hint: "Миний мэдээлэл, захиалгууд" },
] as const;

/** Хуудас идэвхтэй эсэх: "/" зөвхөн яг таарахад, бусад нь эхлэлээрээ. */
function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Зүүн талаас гулсаж гарч ирдэг мэдээллийн самбар (бүх дэлгэцэнд).
 * Esc, гадна дарах, хаах товч, эсвэл холбоос сонгоход хаагдана; фокус самбар дотор хоригдоно.
 */
export function SiteMenu({ categories }: { categories: MenuCategory[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="group -ml-2 flex h-11 items-center gap-3 px-2 text-sm"
        aria-label="Цэс нээх"
      >
        <span aria-hidden className="flex w-6 flex-col gap-[5px]">
          <span className="h-px w-6 bg-current transition-transform duration-300 ease-out-soft group-hover:translate-x-1" />
          <span className="h-px w-4 bg-ember transition-transform duration-300 ease-out-soft group-hover:translate-x-2" />
        </span>
        <span className="hidden sm:inline">Цэс</span>
      </SheetTrigger>

      <SheetContent
        side="left"
        showCloseButton={false}
        className={cn(
          "site-menu gap-0 overflow-y-auto overscroll-contain border-border bg-night p-0 text-snow duration-500",
          "w-full data-[side=left]:w-full sm:data-[side=left]:max-w-none md:data-[side=left]:w-[min(920px,86vw)]",
          "data-[side=left]:data-ending-style:-translate-x-full data-[side=left]:data-starting-style:-translate-x-full",
          "data-ending-style:opacity-100 data-starting-style:opacity-100",
        )}
      >
        <MenuPanel categories={categories} close={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

/**
 * Самбарын агуулга. Зөвхөн нээгдсэн үед (хөтөч дээр) render хийгдэнэ — тиймээс
 * usePathname() энд prerender-ийг хориглохгүй.
 */
function MenuPanel({
  categories,
  close,
}: {
  categories: MenuCategory[];
  close: () => void;
}) {
  const pathname = usePathname();
  // Мөр бүрийн гарч ирэх дараалал
  let n = 0;
  const step = () => ({ "--i": n++ }) as React.CSSProperties;

  return (
    <>
      {/* Толгой */}
      <div className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between border-b border-border bg-night/95 px-5 backdrop-blur-sm md:h-20 md:px-10">
        <SheetTitle className="font-heading font-sharp text-xl font-bold tracking-[-0.03em] text-snow">
          MCK<span className="text-ember">.</span>
        </SheetTitle>
        <SheetDescription className="sr-only">
          Хуудсууд, ангилал, хайлт, холбоо барих мэдээлэл
        </SheetDescription>
        <SheetClose className="group -mr-2 flex h-11 items-center gap-3 px-2 text-sm text-cloud hover:text-snow">
          <span className="hidden sm:inline">Хаах</span>
          <span aria-hidden className="relative block size-5">
            <span className="absolute top-1/2 left-0 h-px w-5 rotate-45 bg-current transition-transform duration-300 group-hover:rotate-[135deg]" />
            <span className="absolute top-1/2 left-0 h-px w-5 -rotate-45 bg-ember transition-transform duration-300 group-hover:rotate-45" />
          </span>
          <span className="sr-only">Цэс хаах</span>
        </SheetClose>
      </div>

      <div className="grid flex-1 md:grid-cols-[1.15fr_1fr]">
        {/* ── Үндсэн хуудсууд ─────────────────────────── */}
        <nav
          aria-label="Үндсэн хуудсууд"
          className="border-border px-5 py-8 md:border-r md:px-10 md:py-12"
        >
          <p
            className="site-menu__item mb-4 text-eyebrow text-cloud/55 uppercase"
            style={step()}
          >
            Хуудсууд
          </p>
          <ul>
            {MAIN_LINKS.map((l, i) => {
              const active = isActive(pathname, l.href);
              return (
                <li key={l.href} className="site-menu__item" style={step()}>
                  <Link
                    href={l.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className="group flex items-center gap-4 border-b border-border py-4 md:py-5"
                  >
                    <span className="w-6 text-xs text-ember tabular-nums">
                      0{i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block font-heading font-sharp text-[clamp(1.75rem,7vw,2.75rem)] leading-none font-semibold tracking-[-0.03em] transition-[color,transform] duration-300 ease-out-soft group-hover:translate-x-2 group-hover:text-ember",
                          active ? "text-ember" : "text-snow",
                        )}
                      >
                        {l.label}
                      </span>
                      <span className="mt-1.5 block text-xs text-cloud/55">
                        {l.hint}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="text-lg text-cloud/40 transition-[color,transform] duration-300 ease-out-soft group-hover:translate-x-1 group-hover:text-ember"
                    >
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* ── Хайлт, ангилал, холбоо барих ─────────────── */}
        <div className="flex flex-col gap-10 bg-night-2/50 px-5 py-8 md:px-10 md:py-12">
          <form
            action="/shop"
            role="search"
            className="site-menu__item"
            style={step()}
            onSubmit={close}
          >
            <label
              htmlFor="menu-search"
              className="mb-3 block text-eyebrow text-cloud/55 uppercase"
            >
              Хайх
            </label>
            <div className="flex">
              <input
                id="menu-search"
                name="q"
                type="search"
                placeholder="Цамц, ороолт…"
                className="h-12 min-w-0 flex-1 border border-r-0 border-border bg-night px-4 text-base text-snow placeholder:text-cloud/40 focus:border-ember focus:outline-none"
              />
              <button
                type="submit"
                className="h-12 shrink-0 bg-ember px-5 text-sm font-semibold text-night transition-colors hover:bg-ember-strong"
              >
                Хайх
              </button>
            </div>
          </form>

          {categories.length > 0 && (
            <section
              aria-labelledby="menu-cats"
              className="site-menu__item"
              style={step()}
            >
              <div className="mb-3 flex items-baseline justify-between">
                <h2
                  id="menu-cats"
                  className="text-eyebrow text-cloud/55 uppercase"
                >
                  Ангилал
                </h2>
                <Link
                  href="/shop"
                  onClick={close}
                  className="text-xs font-semibold text-ember hover:text-snow"
                >
                  Бүгд →
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-px border border-border bg-border">
                {categories.map((c, i) => {
                  const active = pathname === `/shop/${c.slug}`;
                  return (
                    <li
                      key={c.slug}
                      // Сондгой тоотой бол сүүлийнх нь бүтэн мөр эзэлнэ — хоосон нүд үлдэхгүй
                      className={cn(
                        "bg-night",
                        i === categories.length - 1 &&
                          i % 2 === 0 &&
                          "col-span-2",
                      )}
                    >
                      <Link
                        href={`/shop/${c.slug}`}
                        onClick={close}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-12 items-center justify-between gap-2 px-4 text-sm transition-colors hover:bg-night-3 hover:text-snow",
                          active ? "text-ember" : "text-cloud",
                        )}
                      >
                        <span className="truncate">{c.name}</span>
                        <span className="text-xs text-cloud/45 tabular-nums">
                          {c.productCount}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section
            aria-labelledby="menu-contact"
            className="site-menu__item"
            style={step()}
          >
            <h2
              id="menu-contact"
              className="mb-3 text-eyebrow text-cloud/55 uppercase"
            >
              Холбоо барих
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {[...contact, ...social].map((c) => (
                <div key={c.label} className="contents">
                  <dt className="text-cloud/55">{c.label}</dt>
                  <dd className={c.value ? "text-snow" : "text-ember/80"}>
                    {c.value && c.href ? (
                      <a href={c.href} className="hover:text-ember">
                        {c.value}
                      </a>
                    ) : (
                      (c.value ?? SAMPLE)
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <div
            className="site-menu__item mt-auto flex items-center justify-between border-t border-border pt-4"
            style={step()}
          >
            <span className="text-eyebrow text-cloud/55 uppercase">Горим</span>
            <ThemeToggle withLabel className="text-cloud hover:text-snow" />
          </div>

          <p className="site-menu__item text-xs text-cloud/40" style={step()}>
            © MCK Cashmere · Монгол ноолуур
          </p>
        </div>
      </div>
    </>
  );
}
