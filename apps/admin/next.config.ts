import path from "node:path";
import type { NextConfig } from "next";

// The monorepo root, so code in ../../packages/shared can be imported and traced for Vercel.
const root = path.resolve(process.cwd(), "../..");

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: {
    root,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // CORS for the routes the customer app calls. The Android app doesn't need it, but the browser
  // preview (expo web on localhost) does. Auth is a Bearer ID token (no cookies), so "*" is safe.
  async headers() {
    const cors = [
      { key: "Access-Control-Allow-Origin", value: "*" },
      { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
      { key: "Access-Control-Allow-Headers", value: "Content-Type, Authorization" },
      { key: "Access-Control-Max-Age", value: "86400" },
    ];
    return [
      { source: "/api/users/:path*", headers: cors },
      { source: "/api/orders/:path*", headers: cors },
    ];
  },
};

export default nextConfig;
