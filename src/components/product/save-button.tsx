"use client";

import { HeartIcon } from "lucide-react";

import { toggleSaved, useSaved } from "@/lib/prefs/client";
import { cn } from "@/lib/utils";

/** Барааг хадгалах зүрх. `withLabel` — барааны хуудсанд бичигтэй товч. */
export function SaveButton({
  slug,
  name,
  withLabel = false,
  className,
}: {
  slug: string;
  name: string;
  withLabel?: boolean;
  className?: string;
}) {
  const saved = useSaved()?.includes(slug) ?? false;

  return (
    <button
      type="button"
      onClick={() => toggleSaved(slug)}
      aria-pressed={saved}
      aria-label={`${name} — хадгалах`}
      className={cn(
        "group/save flex h-11 items-center justify-center gap-2 text-sm transition-colors",
        withLabel ? "text-cloud hover:text-snow" : "w-11 text-snow",
        className,
      )}
    >
      <HeartIcon
        aria-hidden
        strokeWidth={1.6}
        className={cn(
          "size-5 transition-transform duration-300 ease-out-soft group-hover/save:scale-115 group-active/save:scale-90",
          saved && "save-pop fill-ember text-ember",
        )}
      />
      {withLabel && (saved ? "Хадгалсан" : "Хадгалах")}
    </button>
  );
}
