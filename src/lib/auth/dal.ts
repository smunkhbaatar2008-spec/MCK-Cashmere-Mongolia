import "server-only";

import { redirect } from "next/navigation";

import { LOGIN_PATH } from "./config";
import { readSession, type AdminSession } from "./session";

/**
 * Data Access Layer — админы эрхийг шалгах ЦОРЫН ГАНЦ газар.
 *
 * Дүрэм: админы хуудас бүр болон server action бүр эхэндээ `requireAdmin()`-г
 * дуудна. proxy.ts зөвхөн урьдчилсан шалгалт — түүнд найдахгүй.
 *
 * Cache Components асаалттай үед cookie уншдаг тул дуудагч компонент
 * `<Suspense>` дотор байх ёстой (админы layout үүнийг хангасан).
 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await readSession();
  if (!session) redirect(LOGIN_PATH);
  return session;
}

export async function getAdmin(): Promise<AdminSession | null> {
  return readSession();
}
