import "server-only";

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/** ЗӨВХӨН хөгжүүлэлтийн үед (`npm run dev`, DATABASE_URL-гүй) ашиглах локал хавтас. Git-д ордоггүй. */
export const DEV_DIR = path.join(process.cwd(), ".data");

// Next модулийг олон давхаргад тусад нь ачаалдаг тул дарааллыг globalThis-д нэгтгэнэ
const queues = ((
  globalThis as { __mckQueues?: Map<string, Promise<unknown>> }
).__mckQueues ??= new Map());

/** `.data/<name>` JSON файл: бичилтүүд дарааллаар, түр файлаар дамжиж (тасарвал эвдрэхгүй) хадгалагдана. */
export function jsonStore<T>(name: string, initial: () => T) {
  const file = path.join(DEV_DIR, name);

  /** Файл байхгүй бол null. Эвдэрсэн бол алдаа шиднэ — хоосон гэж үзээд дарж бичихгүй. */
  async function readExisting(): Promise<T | null> {
    try {
      return JSON.parse(await readFile(file, "utf8")) as T;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }

  function mutate<R>(fn: (data: T) => R): Promise<R> {
    const run = (queues.get(file) ?? Promise.resolve()).then(async () => {
      const data = (await readExisting()) ?? initial();
      const result = fn(data);
      await mkdir(DEV_DIR, { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
      await rename(tmp, file);
      return result;
    });
    queues.set(
      file,
      run.catch(() => undefined),
    );
    return run;
  }

  return {
    readExisting,
    read: async () => (await readExisting()) ?? initial(),
    mutate,
  };
}
