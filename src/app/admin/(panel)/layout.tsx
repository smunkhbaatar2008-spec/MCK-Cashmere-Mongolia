import Link from "next/link";
import { Suspense } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { Button } from "@/components/ui/button";

import { logout } from "../actions";

/**
 * Админы бүтэц. Энд cookie уншихгүй — эрхийг хуудас бүр `requireAdmin()`-аар шалгана.
 * Хуудас бүр өөрөө ч Suspense-тэй (админ хуудас хооронд шилжихэд ноорог шууд харагдана).
 */
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 pt-3 md:px-8">
          <Link href="/admin" className="font-heading font-sharp text-lg font-bold tracking-[-0.03em]">
            MCK<span className="text-ember">.</span>{" "}
            <span className="font-sans text-sm font-medium text-muted-foreground">Админ</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="hidden px-3 text-sm text-muted-foreground hover:text-foreground sm:block">
              Сайт руу
            </Link>
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm">
                Гарах
              </Button>
            </form>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          {/* usePathname() динамик хаягтай хуудсанд prerender-ийг зогсоодог тул Suspense дотор */}
          <Suspense fallback={<div className="h-11" />}>
            <AdminNav />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 md:px-8 md:py-14">
        <Suspense fallback={<AdminPageSkeleton />}>{children}</Suspense>
      </main>
    </div>
  );
}

