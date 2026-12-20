import type { MetadataRoute } from "next";

import { getCatalog } from "@/lib/catalog/source";
import { SITE_URL } from "@/lib/site-url";

/** Хуудас, ангилал, барааны жагсаалт. ЖИШЭЭ бараа орохгүй. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, products, isSample } = await getCatalog();
  const pages = ["", "/shop", "/story", "/contact"].map((p) => ({
    url: SITE_URL + p,
  }));
  if (isSample) return pages;
  return [
    ...pages,
    ...categories.map((c) => ({ url: `${SITE_URL}/shop/${c.slug}` })),
    ...products.map((p) => ({
      url: `${SITE_URL}/product/${p.slug}`,
      lastModified: p.createdAt,
    })),
  ];
}
