import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  outputFileTracingIncludes: {
    "/api/**": ["./prisma/generated/client/**"],
  },
};

export default nextConfig;
