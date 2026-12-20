import "server-only";

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { AwsClient } from "aws4fetch";

import { DEV_DIR } from "@/lib/dev-store";

/*
 * Зургийн хадгалалт.
 *  • R2_* хувьсагчид бүрэн бол → Cloudflare R2 (`products/` хавтас), хаяг нь NEXT_PUBLIC_R2_PUBLIC_URL.
 *  • Үгүй бөгөөд хөгжүүлэлтийн үед → `.data/uploads`, хаяг нь /uploads/... (src/app/uploads).
 */
export const UPLOAD_DIR = path.join(DEV_DIR, "uploads");
/** Манай үүсгэсэн файлын нэр л зөвшөөрөгдөнө */
export const UPLOAD_NAME = /^[a-f0-9]{24}-(sm|md|lg)\.webp$/;
const R2_PREFIX = "products/";

type R2 = { client: AwsClient; endpoint: string; publicUrl: string };

function r2(): R2 | null {
  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET,
    NEXT_PUBLIC_R2_PUBLIC_URL,
  } = process.env;
  if (
    !R2_ACCOUNT_ID ||
    !R2_ACCESS_KEY_ID ||
    !R2_SECRET_ACCESS_KEY ||
    !R2_BUCKET ||
    !NEXT_PUBLIC_R2_PUBLIC_URL
  ) {
    return null;
  }
  return {
    client: new AwsClient({
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
      service: "s3",
      region: "auto",
    }),
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}/${R2_PREFIX}`,
    publicUrl: `${NEXT_PUBLIC_R2_PUBLIC_URL.replace(/\/+$/, "")}/${R2_PREFIX}`,
  };
}

export function storageReady(): boolean {
  return r2() !== null || process.env.NODE_ENV !== "production";
}

/** Файлыг хадгалж, нийтийн хаягийг буцаана. */
export async function putImage(name: string, body: Buffer): Promise<string> {
  if (!UPLOAD_NAME.test(name)) throw new Error("Файлын нэр буруу");
  const remote = r2();
  if (remote) {
    const res = await remote.client.fetch(remote.endpoint + name, {
      method: "PUT",
      body: new Uint8Array(body),
      // Нэр бүр давтагдашгүй тул хөтөч үүрд кэшилж болно
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
    if (!res.ok) throw new Error(`R2 ${res.status}`);
    return remote.publicUrl + name;
  }
  if (process.env.NODE_ENV === "production")
    throw new Error("R2 тохируулаагүй");
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), body);
  return `/uploads/${name}`;
}

/** Хаяг манай хадгалалтынх мөн эсэх (админы маягтаас гадны хаяг оруулахгүй). */
export function isOwnImage(url: string): boolean {
  if (/^\/placeholder\/[a-z0-9-]+\.webp$/.test(url)) return true;
  const name = url.slice(url.lastIndexOf("/") + 1);
  if (!UPLOAD_NAME.test(name)) return false;
  return url === `/uploads/${name}` || url === `${r2()?.publicUrl}${name}`;
}

/** Бараанаас хассан зургийг устгана. Амжилтгүй бол зөвхөн бүртгэнэ — хадгалалтыг зогсоохгүй. */
export async function deleteImages(urls: string[]): Promise<void> {
  const remote = r2();
  await Promise.all(
    urls.map(async (url) => {
      const name = url.slice(url.lastIndexOf("/") + 1);
      if (!UPLOAD_NAME.test(name)) return;
      try {
        if (remote && url.startsWith(remote.publicUrl)) {
          const res = await remote.client.fetch(remote.endpoint + name, {
            method: "DELETE",
          });
          if (!res.ok) throw new Error(`R2 ${res.status}`);
        } else if (url.startsWith("/uploads/")) {
          await rm(path.join(UPLOAD_DIR, name), { force: true });
        }
      } catch (e) {
        console.error("deleteImages failed", name, e);
      }
    }),
  );
}
