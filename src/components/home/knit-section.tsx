import { getCatalog } from "@/lib/catalog/source";
import { parseFilters, queryProducts } from "@/lib/catalog/query";

import { KnitStudio } from "./knit-studio";

/** Нүүрний "Өнгөө нэх" — каталогт бодитоор байгаа өнгөнүүдээр. */
export async function KnitSection() {
  const { products } = await getCatalog();
  const colors = queryProducts(products, parseFilters({}))
    .facets.colors.filter((c) => /^#[0-9a-f]{6}$/i.test(c.hex))
    .slice(0, 8)
    .map(({ name, hex, count }) => ({ name, hex, count }));
  if (colors.length < 2) return null;

  return (
    <section
      aria-labelledby="knit-title"
      className="px-5 pb-24 md:px-12 md:pb-36"
    >
      <div className="mx-auto max-w-7xl">
        <KnitStudio colors={colors} />
      </div>
    </section>
  );
}
