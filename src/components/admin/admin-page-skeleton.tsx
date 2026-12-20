/** Админы хуудас ачаалж байх үеийн ноорог. */
export function AdminPageSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Ачаалж байна…</span>
      <div className="h-10 w-48 animate-pulse bg-muted" />
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse bg-muted" />
        ))}
      </div>
    </div>
  );
}
