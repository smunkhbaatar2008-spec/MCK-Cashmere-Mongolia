import type { MetadataRoute } from "next";

import { getCatalog } from "@/lib/catalog/source";
import { SITE_URL } from "@/lib/site-url";

/** ЖИШЭЭ каталогтой үед хайлтын системд огт индекслүүлэхгүй — зохиомол бараа Google-д орохгүй. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { isSample } = await getCatalog();
  if (isSample) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/cart", "/checkout", "/account", "/saved"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
