import Link from "next/link";
import { ViewTransition } from "react";

import { ResponsiveImage } from "@/components/responsive-image";
import { productColors, totalStock, type Product } from "@/lib/catalog/types";
import { formatMNT } from "@/lib/format";
import { cn } from "@/lib/utils";

import { SaveButton } from "./save-button";

type ProductCardProps = {
  product: Product;
  /** ЖИШЭЭ каталог бол үнийн хажууд тэмдэглэнэ */
  isSample?: boolean;
  /** Эхний дэлгэцэнд харагдах эхний картууд (LCP) */
  priority?: boolean;
  sizes?: string;
  className?: string;
  /** Барааны хуудас руу ороход зураг нь урсаж томорно. Нэг хуудсанд нэг бараа хоёр удаа гарвал нэгийг нь false болгоно. */
  morph?: boolean;
};

/**
 * Барааны карт:
 * - хулгана авч очиход (зөвхөн hover-тэй төхөөрөмж) 2 дахь зураг зөөлөн гарна;
 * - "Шинэ" / "Дууссан" шошго, өнгөний дугуй тэмдгүүд, үнэ.
 */
export function ProductCard({
  product,
  isSample,
  priority,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  className,
  morph = true,
}: ProductCardProps) {
  const [first, second] = product.images;
  const colors = productColors(product);
  const soldOut = totalStock(product) === 0;

  const media = (
    <div className="relative aspect-[3/4] overflow-hidden bg-night-2 ring-ember ring-offset-2 ring-offset-night group-focus-visible:ring-2">
      {first && (
        <ResponsiveImage
          image={first}
          sizes={sizes}
          priority={priority}
          alt={product.name}
          className={cn(
            "transition duration-700 ease-out-soft group-hover:scale-[1.03]",
            soldOut && "opacity-60 grayscale-[0.4]",
          )}
        />
      )}
      {second && !soldOut && (
        <ResponsiveImage
          image={second}
          sizes={sizes}
          alt=""
          className="absolute inset-0 opacity-0 transition-opacity duration-500 ease-out-soft [@media(hover:hover)]:group-hover:opacity-100"
        />
      )}

      <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
        {soldOut ? (
          <span className="bg-night px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-cloud uppercase">
            Дууссан
          </span>
        ) : (
          product.isNew && (
            <span className="bg-ember px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-night uppercase">
              Шинэ
            </span>
          )
        )}
      </div>
    </div>
  );

  return (
    <div className={cn("relative", className)}>
      <Link
        href={`/product/${product.slug}`}
        // Хуудсыг бүтнээр нь урьдчилан ачаална — шууд нээгдэж, зураг урсах шилжилт тасрахгүй
        prefetch
        className="group block focus-visible:outline-none"
      >
        {morph ? (
          <ViewTransition
            name={`product-${product.slug}`}
            share="morph"
            default="none"
          >
            {media}
          </ViewTransition>
        ) : (
          media
        )}

        <div className="mt-4 flex flex-col gap-1 md:flex-row md:items-start md:justify-between md:gap-3">
          <h3 className="text-[15px] leading-snug font-semibold text-snow decoration-ember underline-offset-4 group-hover:underline">
            {product.name}
          </h3>
          <p className="shrink-0 text-sm whitespace-nowrap text-cloud tabular-nums">
            {formatMNT(product.price)}
          </p>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <p className="min-w-0 text-[11px] tracking-[0.14em] text-cloud/50 uppercase">
            {product.category.name}
            {isSample && <span className="ml-2 text-ember/80">ЖИШЭЭ</span>}
          </p>
          <ul
            className="flex items-center gap-1"
            aria-label={`Өнгө: ${colors.map((c) => c.name).join(", ")}`}
          >
            {colors.slice(0, 4).map((c) => (
              <li
                key={c.name}
                className="size-3 rounded-full border border-cloud/25"
                style={{ backgroundColor: c.hex }}
                title={c.name}
              />
            ))}
            {colors.length > 4 && (
              <li className="text-[11px] text-cloud/60">
                +{colors.length - 4}
              </li>
            )}
          </ul>
        </div>
      </Link>
      {/* Холбоосын гадна — товчийг холбоос дотор хийж болохгүй */}
      <SaveButton
        slug={product.slug}
        name={product.name}
        className="theme-dark absolute top-1.5 right-1.5 size-10 bg-night/55 text-snow backdrop-blur-sm hover:bg-night/80"
      />
    </div>
  );
}
