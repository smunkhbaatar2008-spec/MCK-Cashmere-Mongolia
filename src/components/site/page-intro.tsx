import { cn } from "@/lib/utils";

type PageIntroProps = {
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
};

/** Дотоод хуудсуудын эхлэл: жижиг шошго + том гарчиг. Толгой хэсгийн доор зай авна. */
export function PageIntro({
  eyebrow,
  title,
  children,
  className,
}: PageIntroProps) {
  return (
    <div
      className={cn("px-5 pt-32 pb-14 md:px-12 md:pt-44 md:pb-20", className)}
    >
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 text-eyebrow text-ember uppercase">{eyebrow}</p>
        <h1 className="font-heading font-sharp text-display-xl font-bold text-snow">
          {title}
        </h1>
        {children && (
          <div className="mt-8 max-w-xl text-base leading-relaxed text-cloud/80">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
