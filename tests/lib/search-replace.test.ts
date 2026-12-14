// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { formatReadingTime } from "@/features/editor/utils/editor-helpers";
import {
  findMatchesInDoc,
  SearchReplaceExtension,
} from "@/lib/tiptap/search-replace-extension";

describe("SearchReplaceExtension & ReadingTime", () => {
  it("finds plain, case-sensitive, and regex matches cleanly", () => {
    const editor = new Editor({
      extensions: [StarterKit, SearchReplaceExtension],
      content: "<p>Mawlio docs sync Mawlio edits and mawlio text 2026.</p>",
    });

    const insensitive = findMatchesInDoc(editor.state.doc, "mawlio", {
      caseSensitive: false,
      useRegex: false,
    });
    expect(insensitive.regexError).toBeNull();
    expect(insensitive.results).toHaveLength(3);

    const sensitive = findMatchesInDoc(editor.state.doc, "Mawlio", {
      caseSensitive: true,
      useRegex: false,
    });
    expect(sensitive.results).toHaveLength(2);

    const regexMatch = findMatchesInDoc(editor.state.doc, "\\d{4}", {
      caseSensitive: false,
      useRegex: true,
    });
    expect(regexMatch.results).toHaveLength(1);

    const invalidRegex = findMatchesInDoc(editor.state.doc, "[unclosed", {
      caseSensitive: false,
      useRegex: true,
    });
    expect(invalidRegex.regexError).toBeTruthy();
    expect(invalidRegex.results).toEqual([]);

    editor.commands.setSearchQuery({
      searchTerm: "Mawlio",
      replaceTerm: "MawlioApp",
      caseSensitive: true,
    });
    editor.commands.replaceAllSearchResults();
    expect(editor.getText()).toContain("MawlioApp docs sync MawlioApp edits");

    editor.destroy();
  });

  it("formats reading time cleanly", () => {
    expect(formatReadingTime(0)).toBe("0 min read");
    expect(formatReadingTime(80)).toBe("< 1 min read");
    expect(formatReadingTime(450)).toBe("3 min read");
  });
});
