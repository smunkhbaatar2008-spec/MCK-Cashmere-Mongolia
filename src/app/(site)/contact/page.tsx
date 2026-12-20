import type { Metadata } from "next";

import { ResponsiveImage } from "@/components/responsive-image";
import { SampleTag } from "@/components/sample-tag";
import { PageIntro } from "@/components/site/page-intro";
import { images } from "@/content/images";
import { contact, social, type ContactItem } from "@/content/site";

export const metadata: Metadata = {
  title: "Холбоо барих",
  description: "MCK Cashmere-тэй холбогдох.",
};

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Холбоо барих" title="Бидэнтэй холбогдох.">
        <p>Захиалга, размер, арчилгааны талаар асуух зүйл байвал холбогдоорой.</p>
      </PageIntro>

      <section className="px-5 pb-24 md:px-12 md:pb-36">
        <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-[1fr_1fr] md:gap-20">
          <div>
            <ContactList items={contact} />
            <h2 className="mt-14 mb-2 text-eyebrow text-ember uppercase">Сошиал</h2>
            <ContactList items={social} />
          </div>
          <div className="reveal reveal-media aspect-[4/5] overflow-hidden md:aspect-auto md:min-h-[560px]" aria-hidden>
            <ResponsiveImage image={images.steppeGer} sizes="(min-width: 768px) 50vw, 100vw" alt="" />
          </div>
        </div>
      </section>
    </>
  );
}

function ContactList({ items }: { items: ContactItem[] }) {
  return (
    <dl className="border-t border-border">
      {items.map((item) => (
        <div
          key={item.label}
          className="grid grid-cols-[7rem_1fr] items-baseline gap-4 border-b border-border py-5 md:grid-cols-[9rem_1fr]"
        >
          <dt className="text-sm text-cloud/60">{item.label}</dt>
          <dd className="text-lg text-snow">
            {item.value === null ? (
              <SampleTag />
            ) : item.href ? (
              <a href={item.href} className="underline decoration-ember underline-offset-[6px]">
                {item.value}
              </a>
            ) : (
              item.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
