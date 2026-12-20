/** Өгөгдлийн сан холбогдоогүй үед админд харагдах тайлбар (хоосон төлөв). */
export function SetupNotice({ what }: { what: string }) {
  return (
    <div className="border border-dashed border-border bg-card px-6 py-12 text-center md:py-16">
      <p className="text-eyebrow text-ember uppercase">Тохиргоо хүлээгдэж байна</p>
      <p className="mx-auto mt-4 max-w-md text-base">
        {what} өгөгдлийн сан (Neon PostgreSQL) холбогдсоны дараа энд харагдана.
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        <code className="bg-muted px-1.5 py-0.5 text-xs">.env.local</code> файлд{" "}
        <code className="bg-muted px-1.5 py-0.5 text-xs">DATABASE_URL</code> нэмэгдэхэд идэвхжинэ.
      </p>
    </div>
  );
}
