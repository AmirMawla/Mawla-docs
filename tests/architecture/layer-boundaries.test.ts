import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(process.cwd(), "src");

function collectTsFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(fullPath));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("Clean Architecture layer boundaries", () => {
  it("prevents Prisma imports in domain, services, features, and app layers", () => {
    const restrictedDirs = ["domain", "services", "features", "app"];
    const violations: string[] = [];

    for (const dir of restrictedDirs) {
      for (const file of collectTsFiles(path.join(SRC_ROOT, dir))) {
        const content = fs.readFileSync(file, "utf8");
        if (
          /prisma\/generated|@prisma\/client|@\/lib\/prisma/.test(content)
        ) {
          violations.push(path.relative(SRC_ROOT, file));
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("prevents domain layer from importing Next.js, services, or infrastructure", () => {
    const violations: string[] = [];
    for (const file of collectTsFiles(path.join(SRC_ROOT, "domain"))) {
      const content = fs.readFileSync(file, "utf8");
      if (
        /from\s+["'](?:next\/|@\/services|@\/infrastructure|@\/lib\/)/.test(
          content
        )
      ) {
        violations.push(path.relative(SRC_ROOT, file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("prevents UI features from importing container, services, infrastructure, or calling raw fetch()", () => {
    const violations: string[] = [];
    for (const file of collectTsFiles(path.join(SRC_ROOT, "features"))) {
      const content = fs.readFileSync(file, "utf8");
      if (
        /from\s+["']@\/(?:lib\/container|services|infrastructure)/.test(content) ||
        /\bfetch\s*\(/.test(content)
      ) {
        violations.push(path.relative(SRC_ROOT, file));
      }
    }

    expect(violations).toEqual([]);
  });
});
