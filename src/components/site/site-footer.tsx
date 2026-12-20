import Link from "next/link";

import { contact, navLinks, SAMPLE, social } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="px-5 pt-20 pb-10 md:px-12">
      <div className="mx-auto max-w-7xl">
        <p
          aria-hidden
          className="font-heading font-sharp text-[clamp(3.5rem,18vw,14rem)] leading-[0.85] font-bold tracking-[-0.05em] text-snow/95"
        >
          MCK<span className="text-ember">.</span>
        </p>
        <div className="mt-12 grid gap-10 border-t border-border pt-8 text-sm md:grid-cols-4">
          <div className="leading-7">
            <p className="mb-2 text-snow">Холбоо барих</p>
            {contact.slice(0, 2).map((c) => (
              <p key={c.label} className="text-cloud/75">
                {c.label}: {c.value ?? SAMPLE}
              </p>
            ))}
          </div>
          <div className="leading-7">
            <p className="mb-2 text-snow">Сошиал</p>
            {social.map((s) => (
              <p key={s.label} className="text-cloud/75">
                {s.label}: {s.value ?? SAMPLE}
              </p>
            ))}
          </div>
          <nav aria-label="Доод цэс" className="flex flex-col leading-7">
            <p className="mb-2 text-snow">Цэс</p>
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="w-fit text-cloud/75 hover:text-snow"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="text-xs leading-6 text-cloud/45 md:text-right">
            © MCK Cashmere
            <br />
            Түр зургууд: Unsplash.
          </p>
        </div>
      </div>
    </footer>
  );
}
