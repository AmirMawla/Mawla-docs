import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/domain/**/*.ts",
        "src/services/**/*.ts",
        "src/features/**/utils/**/*.ts",
        "src/lib/**/*.ts",
      ],
      exclude: [
        "src/lib/prisma.ts",
        "src/lib/container.ts",
        "src/lib/api-client.ts",
        "src/domain/types.ts",
        "src/domain/repositories/**",
        "src/domain/services/**",
        "src/services/parsers/file-parser.interface.ts",
      ],
    },
  },
});
