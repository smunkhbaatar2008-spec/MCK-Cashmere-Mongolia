import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/site/empty-state";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Хуудас олдсонгүй" };

/** 404 — олдоогүй бүх хаягт. Root layout-д шууд рендерлэгдэх тул толгой, хөлийг өөрөө агуулна. */
export default function NotFound() {
  return (
    <div className="relative flex min-h-svh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <EmptyState
          eyebrow="404"
          title={
            <>
              Энэ зам говьд
              <br />
              <span className="text-ember">төөрчээ.</span>
            </>
          }
          actions={
            <>
              <Link href="/" className={buttonVariants()}>
                Нүүр хуудас
              </Link>
              <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
                Дэлгүүр
              </Link>
            </>
          }
        >
          Таны хайсан хуудас олдсонгүй. Хаяг буруу бичигдсэн эсвэл хуудас устсан байж магадгүй.
        </EmptyState>
      </main>
      <SiteFooter />
    </div>
  );
}
