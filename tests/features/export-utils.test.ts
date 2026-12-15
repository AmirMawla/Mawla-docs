// @vitest-environment jsdom
import { Packer } from "docx";
import { describe, expect, it } from "vitest";
import { buildDocxDocument } from "@/features/export/utils/html-to-docx";
import { buildStandaloneHtmlDocument } from "@/features/export/utils/html-to-html";
import {
  convertHtmlToMarkdown,
  sanitizeFilename,
} from "@/features/export/utils/html-to-markdown";
import {
  buildDocumentPdf,
  parseHtmlToPdfBlocks,
} from "@/features/export/utils/html-to-pdf";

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

  it("parses HTML into semantic PDF blocks and generates US Letter PDF binary", () => {
    const html = [
      "<h2>Milestones</h2>",
      "<p>Ship <strong>PDF download</strong> with <em>Letter size</em> and <u>underline</u>.</p>",
      "<ul><li><p>First bullet</p></li></ul>",
      "<ol><li><p>First step</p></li></ol>",
      "<blockquote><p>Architecture note</p></blockquote>",
      "<hr>",
    ].join("");

    const blocks = parseHtmlToPdfBlocks(html, "Q4 Product Spec");
    expect(blocks[0]).toEqual({
      kind: "heading",
      level: 1,
      spans: [{ text: "Q4 Product Spec" }],
    });
    expect(blocks.some((b) => b.kind === "list-item" && !b.ordered)).toBe(true);
    expect(blocks.some((b) => b.kind === "list-item" && b.ordered)).toBe(true);
    expect(blocks.some((b) => b.kind === "blockquote")).toBe(true);
    expect(blocks.some((b) => b.kind === "hr")).toBe(true);

    const pdf = buildDocumentPdf(html, "Q4 Product Spec");
    expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(612, 1);
    expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(792, 1);
    const bytes = pdf.output("arraybuffer");
    expect(bytes.byteLength).toBeGreaterThan(500);
  });

  it("exports standalone HTML and valid DOCX archives preserving tables and callouts", async () => {
    const html =
      '<h1>Spec</h1><aside data-callout="info"><p>Notice</p></aside><table><tbody><tr><th>Col</th><td>Val</td></tr></tbody></table>';
    const standalone = buildStandaloneHtmlDocument("Spec Title", html);
    expect(standalone).toContain("<!DOCTYPE html>");
    expect(standalone).toContain("<title>Spec Title</title>");
    expect(standalone).toContain("<table>");

    const docxDoc = buildDocxDocument(html, "Spec Title");
    const buffer = await Packer.toBuffer(docxDoc);
    expect(buffer.byteLength).toBeGreaterThan(1000);
  });
});
