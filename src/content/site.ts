/**
 * Сайтын ерөнхий мэдээлэл — цэс, холбоо барих.
 * "ЖИШЭЭ" гэсэн утгуудыг брэндээс бодит мэдээлэл ирэхэд энд солино.
 */

export const SAMPLE = "ЖИШЭЭ";

export const navLinks = [
  { href: "/shop", label: "Дэлгүүр" },
  { href: "/story", label: "Түүх" },
  { href: "/contact", label: "Холбоо барих" },
] as const;

export type ContactItem = {
  label: string;
  /** null бол "ЖИШЭЭ" гэж харуулна. */
  value: string | null;
  /** tel:, mailto: эсвэл https:// холбоос (бодит утга ирэхэд). */
  href?: string;
};

export const contact: ContactItem[] = [
  { label: "Утас", value: null },
  { label: "Имэйл", value: null },
  { label: "Хаяг", value: null },
  { label: "Ажлын цаг", value: null },
];

export const social: ContactItem[] = [
  { label: "Instagram", value: null },
  { label: "Facebook", value: null },
];

/**
 * Захиалгын нөхцөл. null = брэнд хараахан тодорхойлоогүй → дэлгэц дээр "ЖИШЭЭ".
 * Бодит мэдээлэл ирэхэд зөвхөн энд солино.
 */
export const orderTerms = {
  /** Хүргэлтийн нөхцөл (жишээ нь "Улаанбаатарт 2–3 хоногт, үнэгүй") */
  delivery: null as string | null,
  /** Буцаалт, солилтын нөхцөл */
  returns: null as string | null,
};

/** Дансаар шилжүүлэх мэдээлэл. null бол "ЖИШЭЭ" гэж харуулна. */
export const bankTransfer: ContactItem[] = [
  { label: "Банк", value: null },
  { label: "Дансны дугаар", value: null },
  { label: "Хүлээн авагч", value: null },
];

/** Хүргэлтийн хаяг — нийслэл ба 21 аймаг. */
export const CITIES = [
  "Улаанбаатар",
  "Архангай",
  "Баян-Өлгий",
  "Баянхонгор",
  "Булган",
  "Говь-Алтай",
  "Говьсүмбэр",
  "Дархан-Уул",
  "Дорноговь",
  "Дорнод",
  "Дундговь",
  "Завхан",
  "Орхон",
  "Өвөрхангай",
  "Өмнөговь",
  "Сүхбаатар",
  "Сэлэнгэ",
  "Төв",
  "Увс",
  "Ховд",
  "Хөвсгөл",
  "Хэнтий",
] as const;
