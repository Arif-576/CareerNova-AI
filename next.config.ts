import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["pdf-parse"],
  // Keep `next dev` artifacts separate from `next build` output. Both commands
  // otherwise mutate `.next`, which can leave a running dev server with stale
  // manifests or references to chunks that a build has replaced.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  experimental: {
    // Prevent build-time worker exhaustion on memory-constrained Windows hosts.
    cpus: 1,
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }];
  },
};
export default config;
