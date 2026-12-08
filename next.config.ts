import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    NEXT_PUBLIC_COLLAB_WS_ENABLED:
      process.env.NEXT_PUBLIC_COLLAB_WS_ENABLED ??
      (process.env.VERCEL ? "false" : "true"),
  },
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  outputFileTracingIncludes: {
    "/api/**": ["./prisma/generated/client/**"],
  },
};

export default nextConfig;
