import { NextResponse, type NextRequest } from "next/server";

import { LOGIN_PATH, SESSION_COOKIE } from "@/lib/auth/config";

/**
 * Урьдчилсан (optimistic) шалгалт: session cookie огт байхгүй бол нэвтрэх хуудас руу
 * шилжүүлнэ. Cookie-ийн гарын үсэг, хугацааг энд шалгахгүй — жинхэнэ шалгалт
 * хуудас, server action бүрийн `requireAdmin()`-д (src/lib/auth/dal.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname !== LOGIN_PATH && !request.cookies.has(SESSION_COOKIE)) {
    const url = new URL(LOGIN_PATH, request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
