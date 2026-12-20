import "server-only";

import { randomUUID } from "node:crypto";

import { getDb } from "@/lib/db";
import { jsonStore } from "@/lib/dev-store";
import type { OrderStatusId, PaymentStatusId } from "@/lib/orders/labels";

/*
 * Бүртгэлтэй хэрэглэгч, тэдний захиалгыг хадгалах давхарга.
 *
 *  • DATABASE_URL байвал → PostgreSQL (Prisma). Жинхэнэ горим.
 *  • Байхгүй бөгөөд хөгжүүлэлтийн үед (`npm run dev`) → төслийн `.data/store.json` файл.
 *    Ингэснээр өгөгдлийн сангүйгээр ч бүртгэл, захиалгыг бодитоор туршиж болно.
 *    Production-д энэ горим УНТАРНА (Vercel-ийн файлын систем түр зуурын).
 */

export type StoreMode = "db" | "file" | "none";

export function storeMode(): StoreMode {
  if (getDb()) return "db";
  return process.env.NODE_ENV === "production" ? "none" : "file";
}

export type Customer = {
  id: string;
  phone: string;
  name: string;
  email: string | null;
  city: string | null;
  district: string | null;
  address: string | null;
  createdAt: Date;
};

export type CustomerOrderItem = {
  productName: string;
  productSlug: string;
  colorName: string;
  size: string;
  unitPrice: number;
  quantity: number;
};

export type CustomerOrder = {
  number: string;
  publicToken: string | null;
  total: number;
  status: OrderStatusId;
  paymentStatus: PaymentStatusId;
  city: string;
  district: string;
  address: string;
  createdAt: Date;
  items: CustomerOrderItem[];
  /** ЖИШЭЭ каталогоос өгсөн (файл горим) */
  sample: boolean;
};

export type CustomerWithStats = Customer & {
  orderCount: number;
  spent: number;
  lastOrderAt: Date | null;
};

// ── Файл горим ───────────────────────────────────────────────

type FileCustomer = Omit<Customer, "createdAt"> & {
  passwordHash: string;
  createdAt: string;
};
/** Локал захиалга. Зочных бол customerId = null. */
export type FileOrder = Omit<CustomerOrder, "createdAt"> & {
  id: string;
  customerId: string | null;
  customerName: string;
  phone: string;
  email: string | null;
  note: string | null;
  createdAt: string;
};
type FileData = { customers: FileCustomer[]; orders: FileOrder[] };

/** Хэрэглэгч, захиалга хоёулаа нэг файлд (src/lib/orders/admin.ts ч ашиглана) */
export const localStore = jsonStore<FileData>("store.json", () => ({
  customers: [],
  orders: [],
}));
const readFileData = localStore.read;
const mutate = localStore.mutate;

/** Нууц үгийн hash-ийг хэзээ ч гадагш гаргахгүй — талбаруудыг тодорхой сонгоно */
const fromFile = (c: FileCustomer): Customer => ({
  id: c.id,
  phone: c.phone,
  name: c.name,
  email: c.email,
  city: c.city,
  district: c.district,
  address: c.address,
  createdAt: new Date(c.createdAt),
});
const orderFromFile = (o: FileOrder): CustomerOrder => ({
  number: o.number,
  publicToken: o.publicToken,
  total: o.total,
  status: o.status,
  paymentStatus: o.paymentStatus,
  city: o.city,
  district: o.district,
  address: o.address,
  sample: o.sample,
  items: o.items,
  createdAt: new Date(o.createdAt),
});

function assertMode(): Exclude<StoreMode, "none"> {
  const m = storeMode();
  if (m === "none")
    throw new Error(
      "Хэрэглэгчийн бүртгэлд өгөгдлийн сан (DATABASE_URL) шаардлагатай.",
    );
  return m;
}

// ── Нийтийн функцууд ─────────────────────────────────────────

export async function findCredentials(
  phone: string,
): Promise<{ id: string; passwordHash: string } | null> {
  if (assertMode() === "db") {
    return getDb()!.customer.findUnique({
      where: { phone },
      select: { id: true, passwordHash: true },
    });
  }
  const c = (await readFileData()).customers.find((x) => x.phone === phone);
  return c ? { id: c.id, passwordHash: c.passwordHash } : null;
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const mode = storeMode();
  if (mode === "none") return null;
  if (mode === "db") {
    return getDb()!.customer.findUnique({
      where: { id },
      select: {
        id: true,
        phone: true,
        name: true,
        email: true,
        city: true,
        district: true,
        address: true,
        createdAt: true,
      },
    });
  }
  const c = (await readFileData()).customers.find((x) => x.id === id);
  return c ? fromFile(c) : null;
}

export class PhoneTakenError extends Error {}

export async function createCustomer(input: {
  phone: string;
  name: string;
  email: string | null;
  passwordHash: string;
}): Promise<string> {
  if (assertMode() === "db") {
    try {
      const c = await getDb()!.customer.create({
        data: input,
        select: { id: true },
      });
      return c.id;
    } catch (e) {
      if ((e as { code?: string }).code === "P2002")
        throw new PhoneTakenError();
      throw e;
    }
  }
  return mutate((d) => {
    if (d.customers.some((x) => x.phone === input.phone))
      throw new PhoneTakenError();
    const id = randomUUID();
    d.customers.push({
      id,
      ...input,
      city: null,
      district: null,
      address: null,
      createdAt: new Date().toISOString(),
    });
    return id;
  });
}

export async function updateCustomer(
  id: string,
  data: {
    name: string;
    email: string | null;
    city: string;
    district: string;
    address: string;
  },
): Promise<void> {
  if (assertMode() === "db") {
    await getDb()!.customer.update({ where: { id }, data });
    return;
  }
  await mutate((d) => {
    const c = d.customers.find((x) => x.id === id);
    if (c) Object.assign(c, data);
  });
}

/** Файл горимд захиалга хадгална (DB горимд checkout өөрөө Order үүсгэнэ). */
export async function recordFileOrder(
  order: Omit<FileOrder, "createdAt" | "id">,
): Promise<void> {
  if (storeMode() !== "file") return;
  await mutate((d) => {
    d.orders.unshift({
      ...order,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    });
  });
}

export async function customerOrders(
  customerId: string,
): Promise<CustomerOrder[]> {
  const mode = storeMode();
  if (mode === "none") return [];
  if (mode === "db") {
    const rows = await getDb()!.order.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { items: true },
    });
    return rows.map((o) => ({
      number: o.number,
      publicToken: o.publicToken,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus,
      city: o.city,
      district: o.district,
      address: o.address,
      createdAt: o.createdAt,
      sample: false,
      items: o.items.map((i) => ({
        productName: i.productName,
        productSlug: i.productSlug,
        colorName: i.colorName,
        size: i.size,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
      })),
    }));
  }
  return (await readFileData()).orders
    .filter((o) => o.customerId === customerId)
    .map(orderFromFile);
}

/** Админд: хэрэглэгчдийн жагсаалт (хайлт, хуудаслалт). */
export async function listCustomers(opts: {
  q?: string;
  page: number;
  pageSize: number;
}): Promise<{ customers: CustomerWithStats[]; total: number }> {
  const mode = storeMode();
  if (mode === "none") return { customers: [], total: 0 };
  const q = opts.q?.trim().toLowerCase();

  if (mode === "db") {
    const db = getDb()!;
    const where = q
      ? {
          OR: [
            { phone: { contains: q } },
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      db.customer.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (opts.page - 1) * opts.pageSize,
        take: opts.pageSize,
        select: {
          id: true,
          phone: true,
          name: true,
          email: true,
          city: true,
          district: true,
          address: true,
          createdAt: true,
          orders: {
            select: { total: true, status: true, createdAt: true },
            orderBy: { createdAt: "desc" },
          },
        },
      }),
      db.customer.count({ where }),
    ]);
    return {
      total,
      customers: rows.map(({ orders, ...c }) => ({
        ...c,
        orderCount: orders.length,
        spent: orders
          .filter((o) => o.status !== "CANCELLED")
          .reduce((s, o) => s + o.total, 0),
        lastOrderAt: orders[0]?.createdAt ?? null,
      })),
    };
  }

  const data = await readFileData();
  const matched = data.customers
    .filter(
      (c) =>
        !q ||
        c.phone.includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const slice = matched.slice(
    (opts.page - 1) * opts.pageSize,
    opts.page * opts.pageSize,
  );
  return {
    total: matched.length,
    customers: slice.map((c) => {
      const orders = data.orders.filter((o) => o.customerId === c.id);
      return {
        ...fromFile(c),
        orderCount: orders.length,
        spent: orders
          .filter((o) => o.status !== "CANCELLED")
          .reduce((s, o) => s + o.total, 0),
        lastOrderAt: orders[0] ? new Date(orders[0].createdAt) : null,
      };
    }),
  };
}
