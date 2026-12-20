import { filtersToQuery, type Filters } from "@/lib/catalog/query";

/** Шүүлтүүрийн нэг утгыг асаах/унтраах холбоос. Шүүлтүүр өөрчлөгдөхөд 1-р хуудас руу буцна. */
export function toggleHref(base: string, f: Filters, key: "color" | "size", value: string): string {
  const list = f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value];
  return base + filtersToQuery({ ...f, [key]: list, page: 1 });
}

export function withHref(base: string, f: Filters, patch: Partial<Filters>): string {
  return base + filtersToQuery({ ...f, page: 1, ...patch });
}
