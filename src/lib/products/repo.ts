import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import type { ImageAsset } from "@/content/images";
import type { PrismaClient } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { deleteImages } from "@/lib/storage";

import { catalogFile, type FileCatalog, type FileProduct } from "./file-store";
import {
  NEW_CATEGORY,
  type ProductImageInput,
  type ProductInput,
  type ProductStatusId,
  slugify,
} from "./schema";

/** Админы барааны бүх уншилт, бичилт. DB → Prisma; байхгүй бол зөвхөн dev-д `.data/catalog.json`. */

export type RepoMode = "db" | "file" | "none";
export function productMode(): RepoMode {
  if (getDb()) return "db";
  return process.env.NODE_ENV === "production" ? "none" : "file";
}

export type AdminCategory = { slug: string; name: string };
export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  composition: string;
  care: string;
  price: number;
  status: ProductStatusId;
  isNew: boolean;
  category: AdminCategory;
  images: ProductImageInput[];
  variants: {
    colorName: string;
    colorHex: string;
    size: string;
    stock: number;
  }[];
  createdAt: Date;
  sample: boolean;
};

const fromAsset = (i: ImageAsset): ProductImageInput => ({
  alt: i.alt,
  width: i.width,
  height: i.height,
  ...i.src,
});
const toAsset = (i: ProductImageInput): ImageAsset => ({
  alt: i.alt,
  width: i.width,
  height: i.height,
  src: { sm: i.sm, md: i.md, lg: i.lg },
  source: i.sm.startsWith("/placeholder/") ? "ЖИШЭЭ" : "upload",
  placeholder: i.sm.startsWith("/placeholder/"),
});

function fromFile(
  p: FileProduct,
  categories: FileCatalog["categories"],
): AdminProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    composition: p.composition ?? "",
    care: p.care ?? "",
    price: p.price,
    status: p.status,
    isNew: p.isNew,
    category: {
      slug: p.category,
      name: categories.find((c) => c.slug === p.category)?.name ?? p.category,
    },
    images: p.images.map(fromAsset),
    variants: p.variants,
    createdAt: new Date(p.createdAt),
    sample: p.seed,
  };
}

const INCLUDE = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { sortOrder: "asc" as const } },
  variants: {
    select: { colorName: true, colorHex: true, size: true, stock: true },
  },
};
type DbProduct = NonNullable<Awaited<ReturnType<typeof findDb>>>;
const findDb = (db: PrismaClient, id: string) =>
  db.product.findUnique({ where: { id }, include: INCLUDE });
const fromDb = (p: DbProduct): AdminProduct => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  description: p.description,
  composition: p.composition ?? "",
  care: p.care ?? "",
  price: p.price,
  status: p.status,
  isNew: p.isNew,
  category: p.category,
  images: p.images.map((i) => ({
    alt: i.alt,
    width: i.width,
    height: i.height,
    sm: i.srcSm,
    md: i.srcMd,
    lg: i.srcLg,
  })),
  variants: p.variants,
  createdAt: p.createdAt,
  sample: false,
});

export async function listAdminProducts(): Promise<AdminProduct[]> {
  const db = getDb();
  if (db) {
    const rows = await db.product.findMany({
      orderBy: { createdAt: "desc" },
      include: INCLUDE,
    });
    return rows.map(fromDb);
  }
  if (productMode() === "none") return [];
  const data = await catalogFile.read();
  return data.products
    .map((p) => fromFile(p, data.categories))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getAdminProduct(
  id: string,
): Promise<AdminProduct | null> {
  const db = getDb();
  if (db) {
    const p = await findDb(db, id);
    return p && fromDb(p);
  }
  if (productMode() === "none") return null;
  const data = await catalogFile.read();
  const p = data.products.find((x) => x.id === id);
  return p ? fromFile(p, data.categories) : null;
}

export async function listAdminCategories(): Promise<AdminCategory[]> {
  const db = getDb();
  if (db) {
    return db.category.findMany({
      select: { slug: true, name: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  }
  if (productMode() === "none") return [];
  return (await catalogFile.read()).categories.map(({ slug, name }) => ({
    slug,
    name,
  }));
}

export class ProductError extends Error {}

/** Давхардахгүй slug: "tsamts", "tsamts-2", … */
function freeSlug(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

const nullable = (s: string) => s || null;
const sameName = (a: string, b: string) =>
  a.toLocaleLowerCase("mn") === b.toLocaleLowerCase("mn");

/** Үүсгэх (id = null) эсвэл засах. Шинэ slug зөвхөн үүсгэхэд гарна — холбоосууд тасрахгүй. */
export async function saveProduct(
  id: string | null,
  input: ProductInput,
): Promise<string> {
  const mode = productMode();
  if (mode === "none")
    throw new ProductError("Өгөгдлийн сан холбогдоогүй байна.");
  const { savedId, removed } =
    mode === "db"
      ? await saveDb(getDb()!, id, input)
      : await saveFile(id, input);
  const kept = new Set(input.images.map((i) => i.lg));
  await deleteImages(
    removed.filter((i) => !kept.has(i.lg)).flatMap((i) => [i.sm, i.md, i.lg]),
  );
  return savedId;
}

type Saved = { savedId: string; removed: ProductImageInput[] };

function saveFile(id: string | null, input: ProductInput): Promise<Saved> {
  return catalogFile.mutate((data) => {
    let category = data.categories.find((c) =>
      input.category === NEW_CATEGORY
        ? sameName(c.name, input.newCategory)
        : c.slug === input.category,
    );
    if (!category) {
      if (input.category !== NEW_CATEGORY)
        throw new ProductError("Ангилал олдсонгүй.");
      const slug = freeSlug(
        slugify(input.newCategory),
        new Set(data.categories.map((c) => c.slug)),
      );
      category = { slug, name: input.newCategory, description: null };
      data.categories.push(category);
    }
    const existing = id ? data.products.find((p) => p.id === id) : undefined;
    if (id && !existing) throw new ProductError("Бараа олдсонгүй.");

    const next = {
      name: input.name,
      price: input.price,
      category: category.slug,
      description: input.description,
      composition: nullable(input.composition),
      care: nullable(input.care),
      status: input.status,
      isNew: input.isNew,
      images: input.images.map(toAsset),
      variants: input.variants.map((v) => {
        const old = existing?.variants.find(
          (o) => o.colorName === v.colorName && o.size === v.size,
        );
        return {
          colorName: v.colorName,
          colorHex: v.colorHex,
          size: v.size,
          stock: old ? Math.max(0, old.stock + v.stock - v.base) : v.stock,
        };
      }),
    };
    if (existing) {
      const removed = existing.images.map(fromAsset);
      Object.assign(existing, next);
      return { savedId: existing.id, removed };
    }
    const created: FileProduct = {
      ...next,
      id: randomUUID(),
      slug: freeSlug(
        slugify(input.name),
        new Set(data.products.map((p) => p.slug)),
      ),
      createdAt: new Date().toISOString(),
      seed: false,
    };
    data.products.push(created);
    return { savedId: created.id, removed: [] };
  });
}

function saveDb(
  db: PrismaClient,
  id: string | null,
  input: ProductInput,
): Promise<Saved> {
  return db.$transaction(
    async (tx) => {
      const takenLike = async (base: string, table: "product" | "category") => {
        const where = { slug: { startsWith: base } };
        const rows =
          table === "product"
            ? await tx.product.findMany({ where, select: { slug: true } })
            : await tx.category.findMany({ where, select: { slug: true } });
        return new Set(rows.map((r) => r.slug));
      };

      let category = await tx.category.findFirst({
        where:
          input.category === NEW_CATEGORY
            ? { name: { equals: input.newCategory, mode: "insensitive" } }
            : { slug: input.category },
        select: { id: true },
      });
      if (!category) {
        if (input.category !== NEW_CATEGORY)
          throw new ProductError("Ангилал олдсонгүй.");
        const base = slugify(input.newCategory);
        category = await tx.category.create({
          data: {
            name: input.newCategory,
            slug: freeSlug(base, await takenLike(base, "category")),
            sortOrder: await tx.category.count(),
          },
          select: { id: true },
        });
      }

      const data = {
        name: input.name,
        price: input.price,
        categoryId: category.id,
        description: input.description,
        composition: nullable(input.composition),
        care: nullable(input.care),
        status: input.status,
        isNew: input.isNew,
      };
      const existing = id ? await findDb(tx as PrismaClient, id) : null;
      if (id && !existing) throw new ProductError("Бараа олдсонгүй.");

      const base = slugify(input.name);
      const productId = existing
        ? (
            await tx.product.update({
              where: { id: existing.id },
              data,
              select: { id: true },
            })
          ).id
        : (
            await tx.product.create({
              data: {
                ...data,
                slug: freeSlug(base, await takenLike(base, "product")),
              },
              select: { id: true },
            })
          ).id;

      await tx.productImage.deleteMany({ where: { productId } });
      if (input.images.length > 0) {
        await tx.productImage.createMany({
          data: input.images.map((i, sortOrder) => ({
            productId,
            alt: i.alt,
            width: i.width,
            height: i.height,
            srcSm: i.sm,
            srcMd: i.md,
            srcLg: i.lg,
            sortOrder,
          })),
        });
      }

      await tx.productVariant.deleteMany({
        where: {
          productId,
          NOT: input.variants.map((v) => ({
            colorName: v.colorName,
            size: v.size,
          })),
        },
      });
      for (const v of input.variants) {
        const key = {
          productId_colorName_size: {
            productId,
            colorName: v.colorName,
            size: v.size,
          },
        };
        const row = await tx.productVariant.upsert({
          where: key,
          create: {
            productId,
            colorName: v.colorName,
            colorHex: v.colorHex,
            size: v.size,
            stock: v.stock,
            sku: `MCK-${randomBytes(5).toString("hex").toUpperCase()}`,
          },
          // Зөвхөн зөрүүг нэмнэ — маягт нээлттэй байх хооронд орсон захиалгыг дарахгүй
          update: {
            colorHex: v.colorHex,
            stock: { increment: v.stock - v.base },
          },
          select: { stock: true },
        });
        if (row.stock < 0)
          await tx.productVariant.update({ where: key, data: { stock: 0 } });
      }
      return {
        savedId: productId,
        removed: existing ? fromDb(existing).images : [],
      };
    },
    { timeout: 20_000 },
  );
}
