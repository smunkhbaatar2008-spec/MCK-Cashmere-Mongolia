"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Тойм" },
  { href: "/admin/products", label: "Бараа" },
  { href: "/admin/orders", label: "Захиалга" },
  { href: "/admin/customers", label: "Хэрэглэгч" },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Админ цэс" className="-mx-1 flex gap-1 overflow-x-auto">
      {links.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium transition-colors",
              active
                ? "border-ember text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
