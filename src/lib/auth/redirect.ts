import { LOGIN_PATH } from "./config";

/**
 * Нэвтэрсний дараа буцах хаягийг аюулгүй болгоно (open redirect-ээс сэргийлнэ):
 * зөвхөн /admin доторх, өөр домэйн руу заахгүй замыг зөвшөөрнө.
 */
export function safeAdminPath(next: string | null | undefined): string {
  if (!next) return "/admin";
  if (!next.startsWith("/admin")) return "/admin";
  if (next.startsWith("//") || next.includes("\\") || next.includes("://")) return "/admin";
  if (next === LOGIN_PATH || next.startsWith(`${LOGIN_PATH}?`) || next.startsWith(`${LOGIN_PATH}/`)) return "/admin";
  const rest = next.slice("/admin".length);
  if (rest !== "" && !rest.startsWith("/") && !rest.startsWith("?")) return "/admin";
  return next;
}
