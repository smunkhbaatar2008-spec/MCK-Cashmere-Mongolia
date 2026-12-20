/**
 * Зочны сонголт: хадгалсан (зүрх) ба сүүлд үзсэн бараа. Cookie-д зөвхөн slug хадгална —
 * нууц зүйл биш тул хөтөч шууд бичиж, сервер уншиж барааг каталогоос олно.
 */
export const SAVED_COOKIE = "mck_saved";
export const RECENT_COOKIE = "mck_recent";
export const MAX_SAVED = 48;
export const MAX_RECENT = 8;

const SLUG = /^[a-z0-9-]{1,80}$/;

/** "a.b.c" → ["a","b","c"]; буруу, давхардсан утгыг хаяна. */
export function parseSlugs(raw: string | undefined, max: number): string[] {
  if (!raw) return [];
  return [...new Set(raw.split(".").filter((s) => SLUG.test(s)))].slice(0, max);
}
