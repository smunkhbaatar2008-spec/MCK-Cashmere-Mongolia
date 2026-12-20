import { images, type ImageAsset } from "@/content/images";

import type { Catalog, Product, Variant } from "./types";

/**
 * ЖИШЭЭ КАТАЛОГ — өгөгдлийн сан холбогдоогүй үед л харагдана.
 * Бараа, үнэ, найрлага, тайлбар бүгд ЗОХИОМОЛ. Дэлгүүрт "ЖИШЭЭ каталог" гэж тэмдэглэгдэнэ.
 */

const SAMPLE_NOTE = "ЖИШЭЭ тайлбар — бодит барааны мэдээлэл биш. Өгөгдлийн сан холбогдоход админаас оруулсан тайлбар харагдана.";
const SAMPLE_COMPOSITION = "ЖИШЭЭ — бодит найрлага биш.";
const SAMPLE_CARE = "ЖИШЭЭ — бодит арчилгааны заавар биш.";

const C = {
  ivory: { colorName: "Цагаан", colorHex: "#ece6da" },
  grey: { colorName: "Саарал", colorHex: "#8f8f8a" },
  camel: { colorName: "Тэмээн шар", colorHex: "#b88a5a" },
  ember: { colorName: "Улбар", colorHex: "#d4582a" },
  charcoal: { colorName: "Нүүрсэн хар", colorHex: "#2e2a27" },
  moss: { colorName: "Хөвд", colorHex: "#5d6a4e" },
};
type ColorKey = keyof typeof C;

const ALL_SIZES = ["XS", "S", "M", "L", "XL"];

/** Үлдэгдлийг давтагдах байдлаар үүсгэнэ (зарим нь 0 — "дууссан" төлөвийг харуулахын тулд) */
function variants(seed: number, colors: ColorKey[], sizes: string[]): Variant[] {
  let n = seed;
  return colors.flatMap((c) =>
    sizes.map((size) => {
      n = (n * 9301 + 49297) % 233280;
      const stock = n % 7 === 0 ? 0 : n % 9;
      return { ...C[c], size, stock };
    }),
  );
}

type Def = {
  slug: string;
  name: string;
  category: (typeof CATEGORIES)[number]["slug"];
  price: number;
  isNew?: boolean;
  daysAgo: number;
  images: ImageAsset[];
  colors: ColorKey[];
  sizes?: string[];
};

const CATEGORIES = [
  { slug: "tsamts", name: "Цамц", description: "ЖИШЭЭ ангилал — сүлжмэл болон өндөр захтай цамцнууд." },
  { slug: "kardigan", name: "Кардиган", description: "ЖИШЭЭ ангилал — товчтой, задгай сүлжмэл." },
  { slug: "daashinz", name: "Даашинз", description: "ЖИШЭЭ ангилал — сүлжмэл даашинз." },
  { slug: "palto", name: "Пальто", description: "ЖИШЭЭ ангилал — пальто, хүрэм." },
  { slug: "umd", name: "Өмд", description: "ЖИШЭЭ ангилал — сүлжмэл өмд, гэрийн өмд." },
  { slug: "oroolt", name: "Ороолт", description: "ЖИШЭЭ ангилал — ороолт, нөмрөг." },
  { slug: "dagaldah", name: "Дагалдах", description: "ЖИШЭЭ ангилал — малгай, бээлий, оймс." },
  { slug: "khuukhed", name: "Хүүхэд", description: "ЖИШЭЭ ангилал — хүүхдийн цамц, малгай." },
  { slug: "ger-akhui", name: "Гэр ахуй", description: "ЖИШЭЭ ангилал — хөнжил, дэрний уут." },
] as const;

const DEFS: Def[] = [
  { slug: "zhishee-suljmel-daashinz", name: "Сүлжмэл даашинз", category: "daashinz", price: 529_000, isNew: true, daysAgo: 1, images: [images.modelIvory, images.textureHeather], colors: ["ivory", "charcoal"] },
  { slug: "zhishee-urt-daashinz", name: "Урт даашинз", category: "daashinz", price: 589_000, daysAgo: 33, images: [images.modelBeige, images.textureOchre], colors: ["camel", "moss"] },
  { slug: "zhishee-palto", name: "Ноолууран пальто", category: "palto", price: 1_190_000, isNew: true, daysAgo: 5, images: [images.modelScarf, images.knitStack], colors: ["camel", "charcoal"] },
  { slug: "zhishee-bogino-khurem", name: "Богино хүрэм", category: "palto", price: 890_000, daysAgo: 45, images: [images.knitStack, images.modelBeige], colors: ["grey", "charcoal"] },
  { slug: "zhishee-suljmel-umd", name: "Сүлжмэл өмд", category: "umd", price: 299_000, daysAgo: 18, images: [images.textureHeather, images.knitStack], colors: ["grey", "charcoal", "camel"] },
  { slug: "zhishee-geriin-umd", name: "Гэрийн өмд", category: "umd", price: 259_000, daysAgo: 70, images: [images.textureOchre, images.textureHeather], colors: ["ivory", "moss"] },
  { slug: "zhishee-khuukhdiin-tsamts", name: "Хүүхдийн цамц", category: "khuukhed", price: 169_000, isNew: true, daysAgo: 7, images: [images.knitStack, images.textureOchre], colors: ["ember", "ivory", "moss"], sizes: ["XS", "S"] },
  { slug: "zhishee-khuukhdiin-malgai", name: "Хүүхдийн малгай", category: "khuukhed", price: 69_000, daysAgo: 25, images: [images.textureOchre, images.knitStack], colors: ["ember", "grey"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-khunjil", name: "Ноолууран хөнжил", category: "ger-akhui", price: 690_000, daysAgo: 12, images: [images.knitStack, images.textureHeather], colors: ["ivory", "camel", "grey"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-deriin-uut", name: "Дэрний уут", category: "ger-akhui", price: 119_000, daysAgo: 55, images: [images.textureHeather, images.knitStack], colors: ["grey", "ember"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-tuvlug", name: "Нөмрөг хөнжил", category: "ger-akhui", price: 459_000, daysAgo: 80, images: [images.textureOchre, images.knitStack], colors: ["camel", "moss"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-suljmel-tsamts", name: "Сүлжмэл цамц", category: "tsamts", price: 389_000, isNew: true, daysAgo: 2, images: [images.modelBeige, images.textureOchre], colors: ["camel", "ivory", "grey"] },
  { slug: "zhishee-undur-zakhtai", name: "Өндөр захтай цамц", category: "tsamts", price: 459_000, isNew: true, daysAgo: 4, images: [images.modelIvory, images.textureHeather], colors: ["ivory", "charcoal"] },
  { slug: "zhishee-nimgen-tsamts", name: "Нимгэн цамц", category: "tsamts", price: 329_000, daysAgo: 20, images: [images.textureHeather, images.modelIvory], colors: ["grey", "moss", "ivory"] },
  { slug: "zhishee-oversize-tsamts", name: "Өргөн цамц", category: "tsamts", price: 499_000, daysAgo: 35, images: [images.knitStack, images.modelBeige], colors: ["camel", "charcoal"] },
  { slug: "zhishee-v-zakhtai", name: "V захтай цамц", category: "tsamts", price: 359_000, daysAgo: 60, images: [images.textureOchre, images.knitStack], colors: ["ember", "grey"] },
  { slug: "zhishee-urt-kardigan", name: "Урт кардиган", category: "kardigan", price: 549_000, isNew: true, daysAgo: 6, images: [images.modelBeige, images.knitStack], colors: ["camel", "grey"] },
  { slug: "zhishee-bogino-kardigan", name: "Богино кардиган", category: "kardigan", price: 419_000, daysAgo: 28, images: [images.textureHeather, images.modelIvory], colors: ["ivory", "moss"] },
  { slug: "zhishee-urgen-oroolt", name: "Өргөн ороолт", category: "oroolt", price: 249_000, isNew: true, daysAgo: 3, images: [images.modelScarf, images.textureOchre], colors: ["ember", "camel", "charcoal"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-nimgen-oroolt", name: "Нимгэн ороолт", category: "oroolt", price: 189_000, daysAgo: 40, images: [images.textureOchre, images.modelScarf], colors: ["ivory", "grey"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-nomrog", name: "Нөмрөг", category: "oroolt", price: 389_000, daysAgo: 75, images: [images.knitStack, images.textureHeather], colors: ["camel", "moss"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-malgai", name: "Малгай", category: "dagaldah", price: 129_000, daysAgo: 15, images: [images.textureHeather, images.knitStack], colors: ["grey", "ember", "charcoal"], sizes: ["Нэг хэмжээ"] },
  { slug: "zhishee-beelii", name: "Бээлий", category: "dagaldah", price: 99_000, daysAgo: 50, images: [images.textureOchre, images.textureHeather], colors: ["camel", "charcoal"], sizes: ["S", "M", "L"] },
  { slug: "zhishee-oims", name: "Оймс", category: "dagaldah", price: 59_000, daysAgo: 90, images: [images.knitStack, images.textureOchre], colors: ["ivory", "grey", "moss"], sizes: ["S", "M", "L"] },
];

export function buildSampleCatalog(): Catalog {
  const now = Date.UTC(2026, 11, 15);
  const products: Product[] = DEFS.map((d, i) => {
    const cat = CATEGORIES.find((c) => c.slug === d.category)!;
    return {
      slug: d.slug,
      name: d.name,
      description: SAMPLE_NOTE,
      composition: SAMPLE_COMPOSITION,
      care: SAMPLE_CARE,
      price: d.price,
      isNew: Boolean(d.isNew),
      createdAt: new Date(now - d.daysAgo * 86_400_000).toISOString(),
      category: { slug: cat.slug, name: cat.name },
      images: d.images,
      variants: variants(i * 37 + 11, d.colors, d.sizes ?? ALL_SIZES),
    };
  });
  return {
    isSample: true,
    categories: CATEGORIES.map((c) => ({
      ...c,
      productCount: products.filter((p) => p.category.slug === c.slug).length,
    })),
    products,
  };
}
