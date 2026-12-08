// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderCollaboratorCaret } from "@/lib/tiptap/extensions";
import {
  computePaginationPlan,
  LETTER_CONTENT_HEIGHT_PX,
} from "@/lib/tiptap/pagination-extension";

describe("US Letter document pagination math", () => {
  it("keeps short documents on page 1 and pads trailing page height", () => {
    const plan = computePaginationPlan([
      { pos: 0, height: 200, marginTop: 0, marginBottom: 16 },
      { pos: 20, height: 300, marginTop: 12, marginBottom: 16 },
    ]);

    expect(plan.pageCount).toBe(1);
    expect(plan.breaks).toEqual([]);
    // 200 + max(16, 12) + 300 = 516px used out of 864px
    expect(plan.lastPageUsedPx).toBe(516);
    expect(plan.trailingPadPx).toBe(LETTER_CONTENT_HEIGHT_PX - 516);
  });

  it("splits multi-page documents cleanly across page boundaries", () => {
    const plan = computePaginationPlan([
      { pos: 0, height: 500, marginTop: 0, marginBottom: 10 },
      { pos: 15, height: 420, marginTop: 10, marginBottom: 10 }, // overflows page 1 -> starts page 2
      { pos: 40, height: 500, marginTop: 10, marginBottom: 10 }, // overflows page 2 -> starts page 3
    ]);

    expect(plan.pageCount).toBe(3);
    expect(plan.breaks).toEqual([
      {
        pos: 15,
        pageNumber: 1,
        remainingOnPagePx: LETTER_CONTENT_HEIGHT_PX - 500,
        inList: false,
      },
      {
        pos: 40,
        pageNumber: 2,
        remainingOnPagePx: LETTER_CONTENT_HEIGHT_PX - 420,
        inList: false,
      },
    ]);
    expect(plan.lastPageUsedPx).toBe(500);
    expect(plan.trailingPadPx).toBe(LETTER_CONTENT_HEIGHT_PX - 500);
  });
});

describe("Image-only collaborator caret renderer", () => {
  it("renders a compact circular image badge without a text background pill", () => {
    const caret = renderCollaboratorCaret({
      name: "Sara Hassan",
      color: "#059669",
      image: "/avatars/sara.svg",
    });

    expect(caret.className).toContain("collaboration-carets__caret");
    expect(caret.style.borderColor).toBe("rgb(5, 150, 105)");
    expect(caret.querySelector(".collaboration-carets__label")).toBeNull();

    const badge = caret.querySelector(".collaboration-carets__badge");
    expect(badge).not.toBeNull();
    const img = badge?.querySelector("img") as HTMLImageElement | null;
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe("/avatars/sara.svg");
    expect(img?.getAttribute("alt")).toBe("Sara Hassan");
  });

  it("falls back to /avatars/default-user.svg when image is missing or unsafe", () => {
    const caret = renderCollaboratorCaret({
      name: "Omar",
      color: "#d97706",
      image: "javascript:alert(1)",
    });

    const img = caret.querySelector("img") as HTMLImageElement | null;
    expect(img?.getAttribute("src")).toBe("/avatars/default-user.svg");
  });
});
