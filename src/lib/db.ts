import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma клиент (Neon PostgreSQL, pooled холболт — DATABASE_URL).
 * DATABASE_URL байхгүй бол null буцаана — каталог ЖИШЭЭ өгөгдөл рүү шилжинэ.
 * Хөгжүүлэлтийн үед hot-reload бүрт шинэ холболт үүсгэхгүйн тулд globalThis-д хадгална.
 */
const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb(): PrismaClient | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!globalForDb.prisma) {
    globalForDb.prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  }
  return globalForDb.prisma;
}
