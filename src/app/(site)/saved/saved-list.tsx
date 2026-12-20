"use client";

import { useSaved } from "@/lib/prefs/client";

type Item = { slug: string; card: React.ReactNode };

/** Зүрхийг болиулмагц карт шууд алга болно; бүгд алга болвол `empty`-г харуулна. */
export function SavedList({
  items,
  empty,
}: {
  items: Item[];
  empty: React.ReactNode;
}) {
  const saved = useSaved();
  const shown = saved ? items.filter((i) => saved.includes(i.slug)) : items;
  if (shown.length === 0) return empty;

  return (
    <div className="px-5 pt-32 pb-28 md:px-12 md:pt-44 md:pb-40">
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 text-eyebrow text-ember uppercase">Хадгалсан</p>
        <h1 className="font-heading font-sharp text-display-xl font-bold text-snow">
          Таалагдсан {shown.length} бараа<span className="text-ember">.</span>
        </h1>
        <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
          {shown.map((i) => (
            <li key={i.slug}>{i.card}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
