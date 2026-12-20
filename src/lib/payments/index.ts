import { bankTransfer, type ContactItem } from "@/content/site";

/**
 * Төлбөрийн давхарга. Одоогоор зөвхөн "Дансаар шилжүүлэх" (гараар баталгаажуулна).
 *
 * QPay зэрэг онлайн төлбөр холбохдоо:
 *  1. prisma PaymentMethod enum-д нэмэх (QPAY аль хэдийн бий),
 *  2. энд `createInvoice(order)` функц бичиж провайдерын API-г дуудах,
 *  3. провайдерын callback-д зориулж Route Handler (app/api/payments/<нэр>/route.ts)
 *     нэмж, гарын үсгийг шалгаад Order.paymentStatus = PAID болгох.
 * Төлбөрийн дүнг ҮРГЭЛЖ өгөгдлийн сан дахь Order.total-оос авна.
 */

export type PaymentMethodId = "BANK_TRANSFER" | "QPAY";

export const PAYMENT_METHODS: {
  id: PaymentMethodId;
  label: string;
  description: string;
  available: boolean;
}[] = [
  {
    id: "BANK_TRANSFER",
    label: "Дансаар шилжүүлэх",
    description:
      "Захиалгын дугаараа гүйлгээний утгад бичнэ. Төлбөр орсны дараа баталгаажна.",
    available: true,
  },
  {
    id: "QPAY",
    label: "QPay",
    description: "Удахгүй нээгдэнэ.",
    available: false,
  },
];

export type PaymentInstructions = {
  title: string;
  details: ContactItem[];
  note: string;
};

export function paymentInstructions(
  method: PaymentMethodId,
  orderNumber: string,
): PaymentInstructions {
  if (method === "BANK_TRANSFER") {
    return {
      title: "Дансаар шилжүүлэх",
      details: [
        ...bankTransfer,
        { label: "Гүйлгээний утга", value: orderNumber },
      ],
      note: "Төлбөр орсны дараа бид захиалгыг баталгаажуулж, хүргэлтийн талаар холбогдоно.",
    };
  }
  return { title: "QPay", details: [], note: "QPay төлбөр удахгүй нээгдэнэ." };
}
