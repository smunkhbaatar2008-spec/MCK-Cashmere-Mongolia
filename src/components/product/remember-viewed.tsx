"use client";

import { useEffect } from "react";

import { rememberViewed } from "@/lib/prefs/client";

/** Барааг "сүүлд үзсэн"-д тэмдэглэнэ (юу ч зурахгүй). */
export function RememberViewed({ slug }: { slug: string }) {
  useEffect(() => rememberViewed(slug), [slug]);
  return null;
}
