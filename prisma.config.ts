import { existsSync } from "node:fs";

import { defineConfig } from "prisma/config";

// Prisma CLI нь .env.local-ыг өөрөө уншдаггүй тул энд ачаална (Next.js-тэй ижил файл).
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migration-д pooler-гүй шууд холболт (DIRECT_URL) хэрэгтэй. Аппликейшн DATABASE_URL (pooled) ашиглана.
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL },
});
