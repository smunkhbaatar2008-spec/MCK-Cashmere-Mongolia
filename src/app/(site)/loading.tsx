/** Хуудас ачаалж байх үеийн төлөв: толгойн доор нимгэн улбар шугам гүйнэ. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="px-5 pt-32 pb-40 md:px-12 md:pt-44">
      <span className="sr-only">Ачаалж байна…</span>
      <div className="mx-auto max-w-7xl">
        <div className="h-[2px] w-full overflow-hidden bg-border">
          <div className="h-full w-1/3 animate-[loading-bar_1.2s_ease-in-out_infinite] bg-ember" />
        </div>
        <div className="mt-10 h-14 w-2/3 animate-pulse bg-night-2 md:h-24" />
        <div className="mt-4 h-14 w-1/2 animate-pulse bg-night-2 md:h-24" />
      </div>
    </div>
  );
}
