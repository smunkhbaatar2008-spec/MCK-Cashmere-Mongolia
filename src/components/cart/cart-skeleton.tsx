/** Сагс, захиалгын хуудас ачаалж байх үеийн дүрс. */
export function CartSkeleton() {
  return (
    <div
      className="px-5 pt-32 pb-24 md:px-12 md:pt-44"
      aria-busy="true"
      aria-label="Ачаалж байна"
    >
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-3 w-20 bg-night-3" />
        <div className="mt-6 h-14 w-64 bg-night-3 md:h-20 md:w-96" />
        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            {[0, 1].map((i) => (
              <div key={i} className="flex gap-5 border-b border-border pb-6">
                <div className="aspect-[3/4] w-24 bg-night-3 md:w-32" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-1/2 bg-night-3" />
                  <div className="h-3 w-1/3 bg-night-3" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-64 bg-night-3" />
        </div>
      </div>
    </div>
  );
}
