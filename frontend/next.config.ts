import type { NextConfig } from "next";

// Browser sirf Next ke apne origin se baat karta hai. /api/* backend ko forward hota hai,
// is liye refresh cookie same-origin rehti hai aur CORS ki zaroorat nahi padti.
const backendUrl = (process.env.BACKEND_URL ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
