"use client";

import { HeartIcon } from "lucide-react";
import Link from "next/link";

import { useSaved } from "@/lib/prefs/client";

/** Толгой хэсгийн "Хадгалсан" холбоос, тоотой. Утсан дээр цэсний самбарт байна. */
export function SavedLink() {
  const count = useSaved()?.length ?? 0;
  return (
    <Link
      href="/saved"
      title="Хадгалсан"
      aria-label={count ? `Хадгалсан, ${count} бараа` : "Хадгалсан бараа"}
      className="relative hidden size-11 items-center justify-center sm:flex"
    >
      <HeartIcon aria-hidden className="size-[18px]" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center bg-ember px-1 text-[10px] font-semibold text-night tabular-nums"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
