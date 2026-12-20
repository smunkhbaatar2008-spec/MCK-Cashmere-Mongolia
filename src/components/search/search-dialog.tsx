"use client";

import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { SearchIndex, SearchItem } from "@/app/api/search/route";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatMNT } from "@/lib/format";

const norm = (s: string) => s.toLocaleLowerCase("mn").normalize("NFKC").trim();

/** Нэрийн эхлэл > нэр дотор > ангилал > өнгө. Үг бүр таарах ёстой. */
function search(items: SearchItem[], query: string): SearchItem[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return items.filter((i) => i.isNew).slice(0, 6);
  return items
    .map((item) => {
      const name = norm(item.name);
      const cat = norm(item.category);
      const colors = item.colors.map(norm);
      let score = 0;
      for (const w of words) {
        if (name.startsWith(w)) score += 8;
        else if (name.includes(w)) score += 5;
        else if (cat.includes(w)) score += 3;
        else if (colors.some((c) => c.includes(w))) score += 2;
        else return { item, score: 0 };
      }
      return { item, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((r) => r.item);
}

/** Толгой хэсгийн шуурхай хайлт. Ctrl/⌘+K эсвэл "/" товчоор нээгдэнэ. */
export function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.(
        "input, textarea, select, [contenteditable]",
      );
      if (
        ((e.ctrlKey || e.metaKey) && e.code === "KeyK") ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Индексийг анх нээхэд л татна
  useEffect(() => {
    if (!open || index) return;
    const ctrl = new AbortController();
    fetch("/api/search", { signal: ctrl.signal })
      .then((r) =>
        r.ok
          ? (r.json() as Promise<SearchIndex>)
          : Promise.reject(new Error(String(r.status))),
      )
      .then((d) => {
        setIndex(d);
        setFailed(false);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      });
    return () => ctrl.abort();
  }, [open, index]);

  const close = () => setOpen(false);
  const results = index ? search(index.items, query) : [];
  const shopHref = query.trim()
    ? `/shop?q=${encodeURIComponent(query.trim())}`
    : "/shop";

  /** Сум товчоор оролт ↔ үр дүн хооронд шилжинэ */
  const onArrow = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const links = [
      ...(listRef.current?.querySelectorAll<HTMLElement>("a") ?? []),
    ];
    if (links.length === 0) return;
    e.preventDefault();
    const at = links.indexOf(document.activeElement as HTMLElement);
    const next =
      e.key === "ArrowDown" ? Math.min(at + 1, links.length - 1) : at - 1;
    (next < 0 ? inputRef.current : links[next])?.focus();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Хайх"
        title="Хайх (Ctrl+K)"
        className="flex size-11 items-center justify-center"
      >
        <SearchIcon aria-hidden className="size-[18px]" />
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        initialFocus={inputRef}
        className="max-h-svh gap-0 overflow-y-auto overscroll-contain border-border bg-night p-0 text-snow"
      >
        <SheetTitle className="sr-only">Бараа хайх</SheetTitle>
        <SheetDescription className="sr-only">
          Бичих явцад үр дүн шууд гарна
        </SheetDescription>
        <div
          className="mx-auto w-full max-w-5xl px-5 pt-5 pb-10 md:px-12 md:pt-10 md:pb-14"
          onKeyDown={onArrow}
        >
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              close();
              router.push(shopHref);
            }}
            className="flex items-center gap-4 border-b border-cloud/30 focus-within:border-ember"
          >
            <SearchIcon aria-hidden className="size-5 shrink-0 text-ember" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Бараа хайх"
              placeholder="Юу хайж байна?"
              maxLength={80}
              autoComplete="off"
              enterKeyHint="search"
              className="h-16 min-w-0 flex-1 bg-transparent font-heading text-2xl font-semibold text-snow outline-none placeholder:text-cloud/35 md:h-20 md:text-4xl"
            />
            <SheetClose className="h-11 shrink-0 px-1 text-sm text-cloud/70 hover:text-snow">
              Хаах
            </SheetClose>
          </form>

          <p
            aria-live="polite"
            className="mt-6 mb-3 text-eyebrow text-cloud/55 uppercase"
          >
            {failed
              ? "Хайлт ачаалсангүй"
              : !index
                ? "Ачаалж байна…"
                : !query.trim()
                  ? "Шинэ бараа"
                  : results.length
                    ? "Олдсон бараа"
                    : "Юу ч олдсонгүй"}
            {index?.isSample && <span className="ml-3 text-ember">ЖИШЭЭ</span>}
          </p>

          <ul ref={listRef} className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {results.map((r) => (
              <li key={r.slug} className="border-b border-border">
                <Link
                  href={`/product/${r.slug}`}
                  onClick={close}
                  className="group flex items-center gap-4 py-3 outline-offset-[-2px]"
                >
                  <span className="block h-16 w-12 shrink-0 overflow-hidden bg-night-2">
                    {r.image && (
                      // eslint-disable-next-line @next/next/no-img-element -- бэлэн жижиг хэмжээ
                      <img
                        src={r.image}
                        alt=""
                        className="size-full object-cover"
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold group-hover:text-ember">
                      {r.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-cloud/55">
                      {r.category} · {r.colors.join(", ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-cloud tabular-nums">
                    {formatMNT(r.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(failed || query.trim()) && (
              <Link
                href={shopHref}
                onClick={close}
                className="flex h-11 items-center bg-ember px-4 text-sm font-semibold text-night hover:bg-ember-strong"
              >
                Дэлгүүрээс хайх →
              </Link>
            )}
            {index?.categories.map((c) => (
              <Link
                key={c.slug}
                href={`/shop/${c.slug}`}
                onClick={close}
                className="flex h-11 items-center border border-border px-4 text-sm text-cloud transition-colors hover:border-ember hover:text-snow"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
