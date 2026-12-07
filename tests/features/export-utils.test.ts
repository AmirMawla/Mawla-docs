// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  convertHtmlToMarkdown,
  sanitizeFilename,
} from "@/features/export/utils/html-to-markdown";

describe("export utils", () => {
  it("converts rich HTML to Markdown preserving headings, B/I/U, lists, blockquotes, and hr", () => {
    const html = [
      "<h2>Overview</h2>",
      "<p>Hello <strong>bold</strong>, <em>italic</em>, and <u>underlined</u>.</p>",
      "<ul><li><p>Bullet one</p></li><li><p>Bullet two</p></li></ul>",
      "<ol><li><p>Step one</p></li><li><p>Step two</p></li></ol>",
      "<blockquote><p>Important quote</p></blockquote>",
      "<hr>",
    ].join("");

    const md = convertHtmlToMarkdown(html, "Q4 Roadmap");

    expect(md.startsWith("# Q4 Roadmap\n\n")).toBe(true);
    expect(md).toContain("## Overview");
    expect(md).toContain("**bold**");
    expect(md).toContain("*italic*");
    expect(md).toContain("<u>underlined</u>");
    expect(md).toContain("-   Bullet one");
    expect(md).toContain("1.  Step one");
    expect(md).toContain("> Important quote");
    expect(md).toContain("---");
  });

  it("does not duplicate title H1 if content already starts with an H1", () => {
    const md = convertHtmlToMarkdown("<h1>Existing Title</h1><p>Body</p>", "Existing Title");
    const h1Count = (md.match(/^# /gm) ?? []).length;
    expect(h1Count).toBe(1);
    expect(md).toContain("# Existing Title");
  });

  it("sanitizes filenames with special chars, long titles, and empty fallback", () => {
    expect(sanitizeFilename("Q4 / Roadmap: 2026*")).toBe("Q4 Roadmap 2026");
    expect(sanitizeFilename("!!!")).toBe("document");
    expect(sanitizeFilename("a".repeat(120)).length).toBeLessThanOrEqual(80);
  });
});
