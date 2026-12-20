import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Зөвхөн `npm run dev`-д: гэрийн Wi-Fi-аар утаснаас (192.168.x.x) нээж шалгахыг зөвшөөрнө.
  allowedDevOrigins: ["192.168.*.*"],
  partialPrefetching: true,
  // Админы зураг: хөтөч эхлээд жижигрүүлж илгээдэг. Vercel-ийн 4.5MB хязгаараас доош.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
