import { execFileSync } from "node:child_process";

function run(command, args) {
  execFileSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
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
