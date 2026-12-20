import Link from "next/link";

import {
  CategoryShowcase,
  NewArrivals,
} from "@/components/home/category-showcase";
import { Intro } from "@/components/home/intro";
import { GobiLoop } from "@/components/home/gobi-loop";
import { KnitSection } from "@/components/home/knit-section";
import { Marquee } from "@/components/home/marquee";
import { ResponsiveImage } from "@/components/responsive-image";
import { SampleTag } from "@/components/sample-tag";
import { buttonVariants } from "@/components/ui/button";
import { images } from "@/content/images";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <>
      <Intro />
      <HeroFiber />

      {/* ── Танилцуулга ────────────────────────────────────────── */}
      <section className="px-5 py-24 md:px-12 md:py-40">
        <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-2 md:items-end">
          <h2 className="font-heading font-sharp text-display-lg font-semibold text-snow">
            <span className="reveal block">Зөөлөн.</span>
            <span className="reveal block">Дулаан.</span>
            <span className="reveal block text-ember">Энгийн.</span>
          </h2>
          <div className="reveal max-w-md text-base leading-relaxed text-cloud/80">
            <p>
              <SampleTag className="mr-2" />
              Брэндийн гол санаа, ноолуурын гарал үүслийн тухай богино
              танилцуулга энд орно. Бодит мэдээлэл ирэх хүртэл энэ текст түр.
            </p>
            <Link
              href="/story"
              className={cn(buttonVariants({ variant: "link" }), "mt-8")}
            >
              Бидний түүх <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <Marquee
        words={["Нэг ширхэг", "Нэг цамц", "Монгол ноолуур", "Говийн жаргал"]}
      />

      <GobiLoop />

      <CategoryShowcase />

      <KnitSection />

      <NewArrivals />
    </>
  );
}

/**
 * Нүүрний гол шийдэл: гүйлгэхэд ноолуурын ширхэгийн ойрын зургаас бүтэн хувцас руу
 * холдоно. Хөдөлгөөний CSS нь globals.css-ийн `.hero-fiber*` классуудад.
 */
function HeroFiber() {
  const heading =
    "font-heading font-sharp text-display-2xl font-bold text-snow";

  return (
    <section className="hero-fiber relative" aria-labelledby="hero-title">
      <div className="sticky top-0 h-svh min-h-[560px] overflow-hidden">
        {/* Давхарга 2: бүтэн хувцас (хөдөлгөөнгүй үед үндсэн зураг) */}
        <div className="hero-fiber__garment absolute inset-0">
          <ResponsiveImage
            image={images.modelBeige}
            sizes="100vw"
            priority
            className="object-[62%_30%]"
          />
        </div>
        {/* Давхарга 1: ноолуурын ширхэг — ойроос */}
        <div className="hero-fiber__fiber absolute inset-0" aria-hidden>
          <ResponsiveImage image={images.textureOchre} sizes="100vw" alt="" />
        </div>

        {/* Текст уншигдахаар доод хэсгийг бараан болгоно */}
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/35 to-night/40" />

        <div className="absolute inset-x-0 bottom-0 px-5 pb-12 md:px-12 md:pb-16">
          <div className="mx-auto max-w-[1600px]">
            <p className="mb-5 flex items-center gap-3 text-eyebrow text-ember uppercase">
              Монгол ноолуур <SampleTag className="text-cloud" />
            </p>
            <h1 id="hero-title" className="relative">
              <span
                aria-hidden
                className={cn(
                  "hero-fiber__step-1 absolute bottom-0 left-0 block",
                  heading,
                )}
              >
                Нэг
                <br />
                ширхэгээс
              </span>
              <span className={cn("hero-fiber__step-2 block", heading)}>
                <span className="sr-only">Нэг ширхэгээс </span>
                нэг цамц
                <br />
                <span className="text-ember">хүртэл.</span>
              </span>
            </h1>

            <div className="mt-8 flex items-end justify-between gap-6">
              <Link href="/shop" className={buttonVariants()}>
                Дэлгүүр <span aria-hidden>→</span>
              </Link>
              {/* Хөдөлгөөнгүй горимд ширхэгийн ойрын зургийг жижгээр харуулна */}
              <figure className="hero-fiber__inset hidden w-32 border border-cloud/30 sm:block md:w-44">
                <div className="aspect-square overflow-hidden">
                  <ResponsiveImage
                    image={images.textureOchre}
                    sizes="176px"
                    alt=""
                  />
                </div>
                <figcaption className="px-2 py-1.5 text-[10px] tracking-[0.15em] uppercase">
                  Ширхэг — ойроос
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        {/* Гүйлгэлтийн явц — нарны шугам */}
        <div className="hero-fiber__progress absolute inset-x-0 bottom-0 h-[3px] origin-left bg-ember" />
      </div>
    </section>
  );
}
