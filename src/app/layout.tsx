import type { Metadata, Viewport } from "next";

import { fontBody, fontDisplay } from "@/lib/fonts";
import { cn } from "@/lib/utils";

import "./globals.css";

const THEME_SCRIPT =
  'try{if(localStorage.getItem("mck-theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}';

export const metadata: Metadata = {
  // OG зураг, canonical-д бүтэн URL үүсгэхэд хэрэгтэй
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "MCK Cashmere — Монгол ноолуур",
    template: "%s · MCK Cashmere",
  },
  description: "MCK Cashmere — Монгол ноолууран хувцасны онлайн дэлгүүр.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1c1a18",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: доорх script html-д data-theme тавьдаг (зөвхөн энэ элементэд хамаарна)
    <html
      lang="mn"
      className={cn(fontDisplay.variable, fontBody.variable)}
      suppressHydrationWarning
    >
      <head>
        {/* Өдөр/шөнийн горимыг будахаас ӨМНӨ тогтооно — анивчихгүй */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-svh">{children}</body>
    </html>
  );
}
