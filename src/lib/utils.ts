import { createCn } from "cn/config";

/**
 * Tailwind классуудыг нийлүүлж, зөрчилдсөнийг арилгана.
 *
 * Анхаар: globals.css-д нэмсэн өөрийн утилитуудыг энд БҮРТГЭНЭ. Эс бөгөөс
 * `text-display-2xl`-ийг өнгө гэж андуураад `text-snow`-той зөрчилдөж устгадаг.
 */
export const cn = createCn<"font-sharp">({
  extend: {
    classGroups: {
      "font-size": [{ text: ["eyebrow", "display-2xl", "display-xl", "display-lg", "display-md"] }],
      "font-sharp": ["font-sharp"],
    },
  },
});
