import { execFileSync } from "node:child_process";

const REVERTED_SYNC_COLUMNS_SQL = [
  'ALTER TABLE "documents" DROP COLUMN IF EXISTS "yjsState", DROP COLUMN IF EXISTS "yjsClock", DROP COLUMN IF EXISTS "syncEpoch";',
  'ALTER TABLE "document_presence" DROP COLUMN IF EXISTS "yjsClientId", DROP COLUMN IF EXISTS "awarenessState", DROP COLUMN IF EXISTS "isTyping";',
];

function run(command, args, options = {}) {
  execFileSync(command, args, {
    stdio: options.input ? ["pipe", "inherit", "inherit"] : "inherit",
    shell: process.platform === "win32",
    ...options,
  });
}

function main() {
  console.log("[vercel-build] Generating Prisma Client...");
  run("npx", ["prisma", "generate", "--config", "prisma7.config.ts"]);

  const dbPushUrl =
    process.env.DIRECT_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.DATABASE_URL?.trim();

  if (dbPushUrl) {
    console.log(
      "[vercel-build] Cleaning up reverted realtime sync columns if present..."
    );
    for (const sql of REVERTED_SYNC_COLUMNS_SQL) {
      run(
        "npx",
        ["prisma", "db", "execute", "--config", "prisma7.config.ts", "--stdin"],
        {
          input: sql,
          env: {
            ...process.env,
            DATABASE_URL: dbPushUrl,
          },
        }
      );
    }

    console.log("[vercel-build] Pushing Prisma schema to database...");
    run("npx", [
      "prisma",
      "db",
      "push",
      "--config",
      "prisma7.config.ts",
      "--url",
      dbPushUrl,
    ]);
  } else {
    console.warn(
      "[vercel-build] DATABASE_URL not set; skipping prisma db push."
    );
  }

  console.log("[vercel-build] Building Next.js production app...");
  run("npx", ["next", "build"]);
}

main();
