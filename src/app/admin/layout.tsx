import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Админ", template: "%s · Админ · MCK" },
  robots: { index: false, follow: false },
};

/** Админ хэсэг бараан "удирдлагын төв" төрхтэй (сайтын үндсэн бараан токенууд). */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="theme-dark min-h-svh bg-background text-foreground">{children}</div>;
}
