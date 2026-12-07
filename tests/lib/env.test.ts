import { describe, expect, it } from "vitest";
import { validateEnv } from "@/lib/env";

describe("validateEnv", () => {
  it("returns validated config when DATABASE_URL is present", () => {
    const env = validateEnv({
      DATABASE_URL: "postgresql://u:p@localhost:5432/db",
      NODE_ENV: "test",
    });

    expect(env).toEqual({
      DATABASE_URL: "postgresql://u:p@localhost:5432/db",
      NODE_ENV: "test",
    });
  });

  it("throws a clear error listing missing DATABASE_URL without leaking values", () => {
    expect(() => validateEnv({ DATABASE_URL: "   " })).toThrow(
      "Missing required environment variable(s): DATABASE_URL"
    );
  });
});
