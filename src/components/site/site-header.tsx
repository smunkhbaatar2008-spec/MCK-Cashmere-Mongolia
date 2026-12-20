import { UserIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { SearchDialog } from "@/components/search/search-dialog";
import { navLinks } from "@/content/site";
import { cartCount } from "@/lib/cart/server";
import { getCatalog } from "@/lib/catalog/source";

import { SavedLink } from "./saved-link";
import { SiteMenu } from "./site-menu";
import { ThemeToggle } from "./theme-toggle";

/**
 * Толгой хэсэг. Хуудасны дээд талд тунгалаг байрлана — нүүрний hero зургийн дээр
 * давхцаж, бусад хуудсанд бараан дэвсгэр дээр харагдана.
 * Зүүн дээд буланд "Цэс" — зүүн талаас гарч ирэх мэдээллийн самбар.
 */
export function SiteHeader() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-30 text-snow">
      <div className="mx-auto grid h-16 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-5 md:h-20 md:px-12">
        <div className="flex items-center gap-3 sm:gap-6">
          <Suspense fallback={<SiteMenu categories={[]} />}>
            <MenuWithCategories />
          </Suspense>
          <Link
            href="/"
            className="font-heading font-sharp text-xl font-bold tracking-[-0.03em]"
            aria-label="MCK Cashmere — нүүр хуудас"
          >
            MCK
          </Link>
        </div>
        <nav aria-label="Үндсэн цэс" className="hidden gap-9 text-sm md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-snow/80 transition-colors hover:text-snow"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="col-start-3 flex items-center justify-end text-sm sm:gap-1 lg:gap-2">
          <SearchDialog />
          {/* Утсан дээр зай хэмнэж, горим ба хадгалсныг цэсний самбарт үлдээнэ */}
          <ThemeToggle className="hidden sm:flex" />
          <SavedLink />
          <Link
            href="/account"
            aria-label="Миний профайл"
            title="Профайл"
            className="flex size-11 items-center justify-center"
          >
            <UserIcon aria-hidden className="size-[18px]" />
          </Link>
          <Suspense fallback={<CartLink count={null} />}>
            <CartLinkWithCount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function MenuWithCategories() {
  const { categories } = await getCatalog();
  return (
    <SiteMenu
      categories={categories.map((c) => ({
        slug: c.slug,
        name: c.name,
        productCount: c.productCount,
      }))}
    />
  );
}

async function CartLinkWithCount() {
  return <CartLink count={await cartCount()} />;
}

/** Сагсны холбоос. count = null бол тоо ачаалж байна (зай нь хадгалагдана). */
function CartLink({ count }: { count: number | null }) {
  return (
    <Link
      href="/cart"
      className="-mr-2 flex h-11 items-center gap-2 px-2"
      aria-label={count === null ? "Сагс" : `Сагс, ${count} бараа`}
    >
      Сагс
      <span
        className={
          count
            ? "flex h-5 min-w-5 items-center justify-center bg-ember px-1.5 text-[11px] font-semibold text-night tabular-nums"
            : "min-w-5 text-center text-ember tabular-nums"
        }
      >
        {count ?? "\u00a0"}
      </span>
    </Link>
  );
}
