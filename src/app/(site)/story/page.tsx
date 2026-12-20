import type { Metadata } from "next";
import Link from "next/link";

import { ResponsiveImage } from "@/components/responsive-image";
import { SampleTag } from "@/components/sample-tag";
import { PageIntro } from "@/components/site/page-intro";
import { buttonVariants } from "@/components/ui/button";
import { images } from "@/content/images";

export const metadata: Metadata = {
  title: "Брэндийн түүх",
  description: "MCK Cashmere брэндийн түүх.",
};

/*
 * Бүх текст ЖИШЭЭ — брэндийн бодит түүх ирэхэд `chapters`-ийг солино.
 * Энд бодит мэт баримт (он, газар, тоо) зохиохгүй.
 */
const chapters = [
  { n: "01", title: "Эхлэл", text: "Брэнд хэзээ, хэн, ямар санаагаар үүсгэн байгуулсан тухай." },
  { n: "02", title: "Ноолуур", text: "Ноолуур хаанаас, ямар малчдаас ирдэг, яагаад тэр газрыг сонгосон тухай." },
  { n: "03", title: "Хийц", text: "Хаана, хэрхэн сүлжиж, ямар стандартаар чанарыг шалгадаг тухай." },
  { n: "04", title: "Цаашид", text: "Брэндийн зорилго, байгаль болон малчдын өмнө хүлээсэн үүрэг." },
];

export default function StoryPage() {
  return (
    <>
      <PageIntro
        eyebrow="Брэндийн түүх"
        title={
          <>
            Бидний
            <br />
            түүх.
          </>
        }
      >
        <p>
          <SampleTag className="mr-2" />
          Энэ хуудасны бүх текст түр. Брэндийн бодит түүхийг хүлээн авмагц солигдоно.
        </p>
      </PageIntro>

      <div className="reveal px-5 md:px-12" aria-hidden>
        <div className="mx-auto aspect-[4/5] max-w-7xl overflow-hidden md:aspect-[21/9]">
          <ResponsiveImage image={images.gobiSky} sizes="(min-width: 1280px) 1280px, 100vw" alt="" priority />
        </div>
      </div>

      <section className="px-5 py-24 md:px-12 md:py-36" aria-label="Бүлгүүд">
        <ol className="mx-auto max-w-7xl border-t border-border">
          {chapters.map((c) => (
            <li
              key={c.n}
              className="reveal grid gap-x-8 gap-y-3 border-b border-border py-10 md:grid-cols-[6rem_1fr_1.3fr] md:items-baseline md:py-14"
            >
              <span className="text-sm tabular-nums text-ember">{c.n}</span>
              <h2 className="font-heading font-sharp text-display-md font-semibold text-snow">{c.title}</h2>
              <p className="max-w-md leading-relaxed text-cloud/80">
                <SampleTag className="mr-2" />
                {c.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-5 md:px-12" aria-hidden>
        <div className="mx-auto grid max-w-7xl gap-3 md:grid-cols-[1.4fr_1fr]">
          <div className="reveal reveal-media aspect-[4/3] overflow-hidden">
            <ResponsiveImage image={images.goats} sizes="(min-width: 768px) 58vw, 100vw" alt="" />
          </div>
          <div className="reveal reveal-media aspect-[4/3] overflow-hidden md:aspect-auto">
            <ResponsiveImage image={images.textureHeather} sizes="(min-width: 768px) 42vw, 100vw" alt="" />
          </div>
        </div>
      </section>

      <section className="px-5 py-24 md:px-12 md:py-40">
        <figure className="reveal mx-auto max-w-4xl">
          <blockquote className="font-heading font-sharp text-display-md font-medium text-snow">
            “Үүсгэн байгуулагчийн үг, эсвэл брэндийн гол итгэл үнэмшил энд орно.”
          </blockquote>
          <figcaption className="mt-6 text-sm text-cloud/60">
            <SampleTag className="mr-2" />
            Нэр, албан тушаал
          </figcaption>
        </figure>
        <div className="mx-auto mt-16 max-w-4xl">
          <Link href="/shop" className={buttonVariants({ size: "lg" })}>
            Цуглуулга үзэх <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </>
  );
}
