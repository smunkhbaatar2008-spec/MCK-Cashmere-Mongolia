import { preload } from "react-dom";

import type { ImageAsset } from "@/content/images";
import { cn } from "@/lib/utils";

type ResponsiveImageProps = {
  image: ImageAsset;
  /**
   * Дэлгэц дээр ямар өргөнтэй харагдахыг хөтчид хэлнэ — хөтөч үүгээр
   * sm/md/lg-ийн аль нэгийг сонгоно. Жишээ: "100vw", "(min-width: 1024px) 25vw, 50vw".
   */
  sizes: string;
  /** Эхний дэлгэцэнд харагдах (LCP) зураг бол true: шууд, өндөр ач холбогдолтой ачаална. */
  priority?: boolean;
  alt?: string;
  className?: string;
};

/**
 * R2 (одоохондоо /public/placeholder) дээр бэлэн байгаа 3 хэмжээг `srcset`-ээр өгдөг зураг.
 * Vercel-ийн зураг боловсруулалтыг санаатайгаар ашиглахгүй тул next/image биш, энгийн <img>.
 */
export function ResponsiveImage({
  image,
  sizes,
  priority = false,
  alt,
  className,
}: ResponsiveImageProps) {
  const srcSet = `${image.src.sm} 480w, ${image.src.md} 960w, ${image.src.lg} 1600w`;

  if (priority) {
    // <head>-д <link rel="preload"> нэмж, зургийг HTML-тэй зэрэг татаж эхэлнэ.
    preload(image.src.lg, {
      as: "image",
      imageSrcSet: srcSet,
      imageSizes: sizes,
      fetchPriority: "high",
    });
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- R2-ийн бэлэн хэмжээг шууд ашиглана
    <img
      src={image.src.md}
      srcSet={srcSet}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={alt ?? image.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding={priority ? "sync" : "async"}
      className={cn("block h-full w-full object-cover", className)}
    />
  );
}
