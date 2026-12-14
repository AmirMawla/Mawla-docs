import { describe, expect, it } from "vitest";
import {
  countWordsAndChars,
  validateDocumentTitle,
} from "@/features/editor/utils/editor-helpers";

describe("editor utils", () => {
  it("counts words and characters accurately", () => {
    expect(countWordsAndChars("")).toEqual({ words: 0, characters: 0 });
    expect(countWordsAndChars("   \n  ")).toEqual({ words: 0, characters: 0 });
    expect(countWordsAndChars("Hello\u00a0world from Mawlio")).toEqual({
      words: 4,
      characters: 23,
    });
  });

  it("validates document titles (trim, non-empty, <= 120 chars)", () => {
    expect(validateDocumentTitle("   ")).toEqual({
      valid: false,
      error: "Title cannot be empty.",
    });
    expect(validateDocumentTitle("x".repeat(121))).toEqual({
      valid: false,
      error: "Title must be 120 characters or fewer.",
    });
    expect(validateDocumentTitle("  My Spec  ")).toEqual({
      valid: true,
      title: "My Spec",
    });
  });
});
