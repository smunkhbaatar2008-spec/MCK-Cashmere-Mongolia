/** Хөгжүүлэлтийн (өгөгдлийн сангүй) горимд админд харагдах тайлбар. */
export function LocalModeNote() {
  return (
    <p className="mb-6 border-l-2 border-tone-warn pl-3 text-sm text-muted-foreground">
      Туршилтын горим: мэдээлэл энэ компьютерын{" "}
      <code className="text-foreground">.data/</code> хавтсанд хадгалагдаж
      байна. DATABASE_URL нэмбэл PostgreSQL-д хадгалагдана.
    </p>
  );
}
