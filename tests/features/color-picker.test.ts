import { describe, expect, it } from "vitest";
import { normalizeColorInput } from "@/features/editor/utils/editor-helpers";

describe("normalizeColorInput", () => {
  it("normalizes 6-char hex, 3-char hex, bare hex, and rgb strings", () => {
    expect(normalizeColorInput("#0F766E")).toBe("#0f766e");
    expect(normalizeColorInput("0f766e")).toBe("#0f766e");
    expect(normalizeColorInput("#abc")).toBe("#aabbcc");
    expect(normalizeColorInput("f90")).toBe("#ff9900");
    expect(normalizeColorInput("rgb(15, 118, 110)")).toBe("#0f766e");
    expect(normalizeColorInput("rgb(255, 0, 128)")).toBe("#ff0080");
  });

  it("rejects invalid or empty color inputs", () => {
    expect(normalizeColorInput("")).toBeNull();
    expect(normalizeColorInput("   ")).toBeNull();
    expect(normalizeColorInput("javascript:alert(1)")).toBeNull();
    expect(normalizeColorInput("#12345")).toBeNull();
  });
});
