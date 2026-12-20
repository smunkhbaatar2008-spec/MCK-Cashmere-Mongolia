import { z } from "zod";

/** ЖИШЭЭ горимд (өгөгдлийн сангүй) амжилтын хуудсанд харуулах товч мэдээлэл. */
export const SAMPLE_ORDER_COOKIE = "mck_sample_order";

export const sampleOrderSchema = z.object({
  number: z.string().max(40),
  total: z.number().int().min(0),
  count: z.number().int().min(0),
  payment: z.enum(["BANK_TRANSFER", "QPAY"]),
});

export type SampleOrderSummary = z.infer<typeof sampleOrderSchema>;
