/**
 * Удаан гулсах том бичиг. Агуулга давхардсан тул -50% хүртэл гулсаад тасралтгүй давтагдана.
 * Хөдөлгөөн багасгах горимд зогсонги.
 */
export function Marquee({ words }: { words: string[] }) {
  const run = words.map((w) => `${w} ·`).join(" ");
  return (
    <div aria-hidden className="overflow-hidden border-y border-border py-6 md:py-8">
      <div className="marquee__track flex w-max whitespace-nowrap">
        {[0, 1].map((i) => (
          <span
            key={i}
            className="pr-8 font-heading font-sharp text-[clamp(2.5rem,8vw,6rem)] leading-none font-bold tracking-[-0.03em] text-transparent [-webkit-text-stroke:1px_rgb(203_205_200/0.45)]"
          >
            {run} {run}
          </span>
        ))}
      </div>
    </div>
  );
}
