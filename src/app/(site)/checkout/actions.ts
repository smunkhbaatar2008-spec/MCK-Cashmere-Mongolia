"use server";

import { cookies, headers } from "next/headers";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { addOrderRef, writeProfile } from "@/lib/account/server";
import { tooManyRequests } from "@/lib/cart/limit";
import { readCustomerId } from "@/lib/customers/session";
import {
  getCustomer,
  recordFileOrder,
  storeMode,
  updateCustomer,
} from "@/lib/customers/store";
import { readCart, resolveCart, writeCart } from "@/lib/cart/server";
import { CATALOG_TAG, getCatalog } from "@/lib/catalog/source";
import { moveFileStock } from "@/lib/products/file-store";
import { getDb } from "@/lib/db";
import {
  type CheckoutField,
  checkoutSchema,
} from "@/lib/orders/checkout-schema";
import { orderNumber, publicToken } from "@/lib/orders/number";
import {
  SAMPLE_ORDER_COOKIE,
  type SampleOrderSummary,
} from "@/lib/orders/sample";

export type CheckoutState = {
  error?: string;
  fieldErrors?: Partial<Record<CheckoutField, string>>;
  /** Алдаа гарвал маягтыг дахин бөглөхгүйн тулд утгуудыг буцаана */
  values?: Record<string, string>;
};

class CheckoutError extends Error {}

const FIELDS = [
  "name",
  "phone",
  "email",
  "city",
  "district",
  "address",
  "note",
  "payment",
  "agree",
  "remember",
] as const;

/**
 * Захиалга өгөх. Бүх үнэ, нийт дүн, үлдэгдлийг ЭНД (сервер) дахин тооцно —
 * клиентээс ирсэн ямар ч үнэд итгэхгүй.
 */
export async function placeOrder(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const values: Record<string, string> = {};
  for (const f of FIELDS) {
    const v = formData.get(f);
    if (typeof v === "string") values[f] = v.slice(0, 600);
  }

  // Бот: хүнд харагдахгүй талбар бөглөгдсөн бол
  if (formData.get("company"))
    return { error: "Захиалга илгээж чадсангүй.", values };

  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) {
    const fe = z.flattenError(parsed.error).fieldErrors;
    const fieldErrors: CheckoutState["fieldErrors"] = {};
    for (const [k, v] of Object.entries(fe))
      if (v?.[0]) fieldErrors[k as CheckoutField] = v[0];
    return { fieldErrors, error: "Маягтын алдааг засна уу.", values };
  }
  const input = parsed.data;

  const ip =
    (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooManyRequests(`order:${ip}`, 5, 10 * 60_000)) {
    return {
      error: "Хэт олон захиалга илгээлээ. Түр хүлээгээд дахин оролдоно уу.",
      values,
    };
  }

  const lines = await readCart();
  if (lines.length === 0) return { error: "Таны сагс хоосон байна.", values };

  // Нэвтэрсэн хэрэглэгч байвал захиалгыг түүнд холбоно
  const customerId = await readCustomerId();
  const customer = customerId ? await getCustomer(customerId) : null;

  const db = getDb();
  let destination: string;

  if (db) {
    // ── Бодит захиалга: үнэ, үлдэгдлийг өгөгдлийн сангаас шууд (кэшгүй) шалгана ──
    try {
      const order = await db.$transaction(async (tx) => {
        const items: {
          productId: string;
          variantId: string;
          productName: string;
          productSlug: string;
          colorName: string;
          size: string;
          unitPrice: number;
          quantity: number;
        }[] = [];
        for (const l of lines) {
          const variant = await tx.productVariant.findFirst({
            where: {
              colorName: l.c,
              size: l.z,
              product: { slug: l.s, status: "ACTIVE" },
            },
            select: {
              id: true,
              product: {
                select: { id: true, name: true, slug: true, price: true },
              },
            },
          });
          if (!variant)
            throw new CheckoutError(
              "Сагсан дахь нэг бараа зарагдахаа больсон байна. Сагсаа шалгана уу.",
            );
          // Үлдэгдэл хүрэлцэх үед л хасна (зэрэг захиалгаас хамгаална)
          const dec = await tx.productVariant.updateMany({
            where: { id: variant.id, stock: { gte: l.q } },
            data: { stock: { decrement: l.q } },
          });
          if (dec.count !== 1) {
            throw new CheckoutError(
              `"${variant.product.name}" (${l.c}, ${l.z}) хүрэлцэхгүй байна. Сагсаа шалгана уу.`,
            );
          }
          items.push({
            productId: variant.product.id,
            variantId: variant.id,
            productName: variant.product.name,
            productSlug: variant.product.slug,
            colorName: l.c,
            size: l.z,
            unitPrice: variant.product.price,
            quantity: l.q,
          });
        }
        const subtotal = items.reduce(
          (s, i) => s + i.unitPrice * i.quantity,
          0,
        );
        const deliveryFee = 0;
        return tx.order.create({
          data: {
            number: orderNumber(new Date()),
            publicToken: publicToken(),
            paymentMethod: input.payment,
            customerName: input.name,
            phone: input.phone,
            email: input.email ?? null,
            city: input.city,
            district: input.district,
            address: input.address,
            note: input.note ?? null,
            customerId: customer?.id ?? null,
            subtotal,
            deliveryFee,
            total: subtotal + deliveryFee,
            items: { create: items },
          },
          select: {
            publicToken: true,
            number: true,
            total: true,
            createdAt: true,
          },
        });
      });
      updateTag(CATALOG_TAG); // үлдэгдэл өөрчлөгдсөн
      await addOrderRef({
        n: order.number,
        t: order.publicToken,
        total: order.total,
        count: lines.reduce((s, l) => s + l.q, 0),
        at: order.createdAt.toISOString(),
        sample: false,
      });
      destination = `/checkout/success?order=${encodeURIComponent(order.publicToken)}`;
    } catch (e) {
      if (e instanceof CheckoutError) return { error: e.message, values };
      console.error("placeOrder failed", e);
      return {
        error:
          "Захиалга хадгалахад алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.",
        values,
      };
    }
  } else {
    // ── Өгөгдлийн сангүй горим. Хөгжүүлэлтийн үед .data/-д хадгалж үлдэгдэл хасна;
    //    production-д ЖИШЭЭ — юу ч хадгалахгүй ──
    const view = resolveCart(lines, await getCatalog());
    if (view.items.length === 0)
      return { error: "Сагсан дахь бараа олдсонгүй.", values };
    if (view.hasStockIssue || view.missing > 0) {
      return {
        error:
          "Сагсан дахь зарим барааны үлдэгдэл өөрчлөгдсөн байна. Сагсаа шалгана уу.",
        values,
      };
    }
    const items = view.items.map((i) => ({
      productName: i.name,
      productSlug: i.slug,
      colorName: i.colorName,
      size: i.size,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
    }));
    const local = storeMode() === "file";
    if (local) {
      const stockLines = items.map((i) => ({ ...i, slug: i.productSlug }));
      if (!(await moveFileStock(stockLines, -1))) {
        return {
          error: "Зарим бараа хүрэлцэхгүй байна. Сагсаа шалгана уу.",
          values,
        };
      }
      updateTag(CATALOG_TAG);
    }
    const summary: SampleOrderSummary = {
      number: orderNumber(new Date(), "ЖИШЭЭ"),
      total: view.total,
      count: view.count,
      payment: input.payment,
    };
    (await cookies()).set(SAMPLE_ORDER_COOKIE, JSON.stringify(summary), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/checkout",
      maxAge: 60 * 30,
    });
    if (local) {
      await recordFileOrder({
        number: summary.number,
        publicToken: null,
        customerId: customer?.id ?? null,
        customerName: input.name,
        phone: input.phone,
        email: input.email ?? null,
        note: input.note ?? null,
        total: summary.total,
        status: "PENDING",
        paymentStatus: "UNPAID",
        city: input.city,
        district: input.district,
        address: input.address,
        sample: true,
        items,
      });
    }
    await addOrderRef({
      n: summary.number,
      total: summary.total,
      count: summary.count,
      at: new Date().toISOString(),
      sample: true,
    });
    destination = "/checkout/success?sample=1";
  }

  // "Мэдээллээ хадгалах" — дараагийн захиалгад маягт автоматаар бөглөгдөнө
  if (values.remember === "on") {
    if (customer) {
      await updateCustomer(customer.id, {
        name: customer.name,
        email: input.email ?? customer.email,
        city: input.city,
        district: input.district,
        address: input.address,
      });
    }
    await writeProfile({
      name: input.name,
      phone: input.phone,
      email: input.email,
      city: input.city,
      district: input.district,
      address: input.address,
    });
  }

  await writeCart([]);
  redirect(destination);
}
