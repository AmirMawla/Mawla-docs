import { describe, expect, it } from "vitest";
import { createEditorExtensions } from "@/lib/tiptap/extensions";
import { slugifyBookmarkId } from "@/lib/tiptap/bookmark-extension";

describe("Mawlio power block Tiptap extensions", () => {
  it("registers all rich-text power blocks and marks cleanly without duplicate names", () => {
    const extensions = createEditorExtensions("Write here...");
    const names = extensions.map((ext) => ext.name);

    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(names.length);

    expect(names).toEqual(
      expect.arrayContaining([
        "codeBlock",
        "callout",
        "toggleBlock",
        "mathBlock",
        "mathInline",
        "bookmark",
        "footnote",
        "table",
        "tableRow",
        "tableHeader",
        "tableCell",
        "taskList",
        "taskItem",
        "textAlign",
        "textStyle",
        "color",
        "highlight",
        "subscript",
        "superscript",
        "link",
        "pagination",
      ])
    );
  });

  it("slugifies bookmark ids safely with a bm- prefix", () => {
    const id = slugifyBookmarkId("API Design & Limits!");
    expect(id).toMatch(/^bm-api-design-limits-[a-z0-9]{4}$/);
  });
});

