import { cn } from "@/lib/utils";

type EmptyStateProps = {
  /** Жижиг шошго, жишээ нь "404" эсвэл "Сагс". */
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  /** Товч, холбоосууд. */
  actions?: React.ReactNode;
  className?: string;
};

/** Хоосон / олдсонгүй / алдаа төлвийн нэгдсэн загвар. */
export function EmptyState({
  eyebrow,
  title,
  children,
  actions,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={cn("px-5 pt-36 pb-28 md:px-12 md:pt-48 md:pb-40", className)}
    >
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 text-eyebrow text-ember uppercase">{eyebrow}</p>
        <h1 className="max-w-4xl font-heading font-sharp text-display-xl font-bold text-snow">
          {title}
        </h1>
        {children && (
          <div className="mt-6 max-w-lg leading-relaxed text-cloud/80">
            {children}
          </div>
        )}
        {actions && <div className="mt-10 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  );
}
