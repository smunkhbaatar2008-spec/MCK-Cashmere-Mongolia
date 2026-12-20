import { Geologica, Golos_Text } from "next/font/google";

/*
 * Брэндийн фонтууд. Хоёулаа Монгол Ө ө Ү ү-г бүрэн агуулдгийг хөтөч дээр шалгасан.
 * Ө, Ү нь `cyrillic-ext` дэд багцад байдаг тул заавал оруулна.
 */

/** Гарчиг: Geologica + "SHRP" (хурц ирмэг) тэнхлэг → `font-heading font-sharp` */
export const fontDisplay = Geologica({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  axes: ["SHRP"],
  variable: "--font-display",
  display: "swap",
});

/** Үндсэн текст: Golos Text */
export const fontBody = Golos_Text({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-body",
  display: "swap",
});
