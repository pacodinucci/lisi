import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep browser-test builds separate from a developer's running server.
  distDir: process.env.AUTH_TEST_BUILD === "1" ? ".next-auth-test" : ".next",
  allowedDevOrigins: ["127.0.0.1"],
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
};

export default nextConfig;
