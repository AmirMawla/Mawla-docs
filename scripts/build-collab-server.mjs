import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const ROOT = process.cwd();

async function main() {
  const distOut = path.join(ROOT, "dist-server", "server.mjs");
  const standaloneDir = path.join(ROOT, ".next", "standalone");
  const standaloneOut = path.join(standaloneDir, "server.mjs");

  const common = {
    entryPoints: [path.join(ROOT, "server.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    tsconfig: path.join(ROOT, "tsconfig.json"),
    packages: "external",
    banner: {
      js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
    },
    logLevel: "info",
  };

  await build({ ...common, outfile: distOut });

  if (fs.existsSync(standaloneDir)) {
    fs.copyFileSync(distOut, standaloneOut);
    console.log(`Copied custom HTTP + WS server to ${standaloneOut}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
