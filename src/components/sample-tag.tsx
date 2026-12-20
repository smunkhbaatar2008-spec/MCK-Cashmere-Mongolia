import { cn } from "@/lib/utils";

/** "ЖИШЭЭ" тэмдэг — бодит бус агуулгыг тодорхой ялгана. Бодит агуулга ирэхэд хасна. */
export function SampleTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block border border-current px-1.5 py-0.5 align-middle font-sans text-[10px] font-semibold tracking-[0.12em] uppercase leading-none",
        className,
      )}
    >
      ЖИШЭЭ
    </span>
  );
}
