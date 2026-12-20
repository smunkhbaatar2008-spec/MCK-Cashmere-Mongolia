"use client";

import { useSyncExternalStore } from "react";

import {
  MAX_RECENT,
  MAX_SAVED,
  parseSlugs,
  RECENT_COOKIE,
  SAVED_COOKIE,
} from "./slugs";

const YEAR = 60 * 60 * 24 * 365;
const listeners = new Set<() => void>();

function readRaw(name: string): string {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : "";
}

function write(name: string, slugs: string[]) {
  document.cookie = `${name}=${slugs.join(".")}; path=/; max-age=${slugs.length ? YEAR : 0}; samesite=lax`;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  // Өөр таб дээр өөрчлөгдсөн бол буцаж ирэхэд шинэчилнэ
  window.addEventListener("focus", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("focus", cb);
  };
}

/** Хадгалсан барааны slug-ууд. Сервер дээр (hydration дуустал) null. */
export function useSaved(): string[] | null {
  const raw = useSyncExternalStore<string | null>(
    subscribe,
    () => readRaw(SAVED_COOKIE),
    () => null,
  );
  return raw === null ? null : parseSlugs(raw, MAX_SAVED);
}

export function toggleSaved(slug: string) {
  const list = parseSlugs(readRaw(SAVED_COOKIE), MAX_SAVED);
  const next = list.includes(slug)
    ? list.filter((s) => s !== slug)
    : [slug, ...list].slice(0, MAX_SAVED);
  write(SAVED_COOKIE, next);
  listeners.forEach((l) => l());
}

export function rememberViewed(slug: string) {
  const list = parseSlugs(readRaw(RECENT_COOKIE), MAX_RECENT);
  write(
    RECENT_COOKIE,
    [slug, ...list.filter((s) => s !== slug)].slice(0, MAX_RECENT),
  );
}
