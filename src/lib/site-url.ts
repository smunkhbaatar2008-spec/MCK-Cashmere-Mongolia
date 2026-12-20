/** Сайтын үндсэн хаяг (SEO холбоосуудад), төгсгөлийн "/"-гүй. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
