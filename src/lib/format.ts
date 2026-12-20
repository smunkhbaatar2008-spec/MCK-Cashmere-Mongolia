/** Тоо, мөнгө, огноог монгол хэлээр форматлах. Мянгатыг нарийн зайгаар (U+202F) тусгаарлана. */

const NNBSP = " ";

export function formatNumber(n: number): string {
  const rounded = Math.round(n);
  const sign = rounded < 0 ? "−" : "";
  return sign + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
}

export function formatMNT(n: number): string {
  return `${formatNumber(n)}${NNBSP}₮`;
}

/** Товчилсон: 12.4 сая, 850 мян, 1.2 тэрбум */
export function compactNumber(n: number): string {
  const abs = Math.abs(n);
  const fmt = (v: number) => (v >= 100 ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, ""));
  if (abs >= 1e9) return `${fmt(n / 1e9)} тэрбум`;
  if (abs >= 1e6) return `${fmt(n / 1e6)} сая`;
  if (abs >= 1e3) return `${fmt(n / 1e3)} мян`;
  return String(Math.round(n));
}

const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

/** "2026-12-15" → "12/15" */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}`;
}

/** "2026-12-15" → "12-р сарын 15" */
export function longDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${MONTHS[Number(m) - 1]}-р сарын ${Number(d)}`;
}

export function formatPercent(n: number): string {
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n * 100).toFixed(1)}%`;
}
