import Link from "next/link";

import type { Category } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

/** Ангиллын цэс — утсан дээр хажуу тийш гүйлгэнэ. */
export function CategoryNav({
  categories,
  active,
  total,
}: {
  categories: Category[];
  active: string | null;
  total: number;
}) {
  const items = [{ slug: null, name: "Бүгд", productCount: total }, ...categories];
  return (
    <nav aria-label="Ангилал" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className="flex min-w-max gap-2 md:gap-3">
        {items.map((c) => {
          const isActive = c.slug === active;
          return (
            <li key={c.slug ?? "all"}>
              <Link
                href={c.slug ? `/shop/${c.slug}` : "/shop"}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-2 border px-4 text-sm transition-colors",
                  isActive
                    ? "border-ember bg-ember font-semibold text-night"
                    : "border-border text-cloud hover:border-cloud/50 hover:text-snow",
                )}
              >
                {c.name}
                <span className={cn("text-xs tabular-nums", isActive ? "text-night/70" : "text-cloud/50")}>
                  {c.productCount}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
