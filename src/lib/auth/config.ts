/**
 * Session cookie-ийн тогтмолууд. `server-only` биш — `proxy.ts` мөн уншина.
 * Production-д `__Host-` угтвар: зөвхөн HTTPS, зөвхөн энэ домэйн, path=/ байхыг хөтөч албадна.
 */
export const SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-mck_admin" : "mck_admin";

/** Session-ийн хугацаа: 8 цаг (нэг ажлын өдөр). */
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export const LOGIN_PATH = "/admin/login";
