import { getCatalog } from "@/lib/catalog/source";
import { productColors } from "@/lib/catalog/types";

export type SearchItem = {
  slug: string;
  name: string;
  category: string;
  colors: string[];
  price: number;
  image: string | null;
  isNew: boolean;
};
export type SearchIndex = {
  isSample: boolean;
  categories: { slug: string; name: string }[];
  items: SearchItem[];
};

/** Шуурхай хайлтын жижиг индекс. Кэштэй каталогоос гарна; хайлтын цонх нээгдэхэд нэг л удаа татна. */
export async function GET() {
  const c = await getCatalog();
  return Response.json({
    isSample: c.isSample,
    categories: c.categories.map(({ slug, name }) => ({ slug, name })),
    items: c.products.map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category.name,
      colors: productColors(p).map((x) => x.name),
      price: p.price,
      image: p.images[0]?.src.sm ?? null,
      isNew: p.isNew,
    })),
  } satisfies SearchIndex);
}
