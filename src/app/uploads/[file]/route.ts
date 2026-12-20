import { readFile } from "node:fs/promises";
import path from "node:path";

import { UPLOAD_DIR, UPLOAD_NAME } from "@/lib/storage";

/** Хөгжүүлэлтийн үед оруулсан зургийг харуулна. Production-д зураг R2-оос ирдэг тул үргэлж 404. */
export async function GET(
  _req: Request,
  { params }: RouteContext<"/uploads/[file]">,
) {
  const { file } = await params;
  if (process.env.NODE_ENV === "production" || !UPLOAD_NAME.test(file))
    return new Response(null, { status: 404 });
  try {
    const body = await readFile(path.join(UPLOAD_DIR, file));
    return new Response(new Uint8Array(body), {
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
