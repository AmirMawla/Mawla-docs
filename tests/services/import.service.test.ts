import { describe, expect, it } from "vitest";
import { ValidationError } from "@/domain/errors/app.errors";
import { MAX_IMPORT_FILE_BYTES } from "@/services/parsers/file-parser.interface";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("ImportService and file parsers", () => {
  it("imports .md files into sanitized semantic HTML and extracts H1 title", async () => {
    const { importService } = buildServices();

    const md = [
      "# Quarterly Goals",
      "",
      "Focus on **quality**, *speed*, and <u>reliability</u>.",
      "",
      "## Priorities",
      "- Item one",
      "- Item two",
      "",
      "1. First step",
      "2. Second step",
      "",
      '<script>alert("xss")</script>',
    ].join("\n");

    const doc = await importService.importFile({
      userId: TEST_USERS.amir.id,
      filename: "notes.MD",
      size: Buffer.byteLength(md),
      rawText: md,
    });

    expect(doc.title).toBe("Quarterly Goals");
    expect(doc.content).toContain("<h1>Quarterly Goals</h1>");
    expect(doc.content).toContain("<h2>Priorities</h2>");
    expect(doc.content).toContain("<strong>quality</strong>");
    expect(doc.content).toContain("<em>speed</em>");
    expect(doc.content).toContain("<u>reliability</u>");
    expect(doc.content).toContain("<ul>");
    expect(doc.content).toContain("<ol>");
    expect(doc.content).not.toContain("<script>");
  });

  it("derives title from filename when Markdown has no H1 and handles empty files", async () => {
    const { importService } = buildServices();

    const doc = await importService.importFile({
      userId: TEST_USERS.amir.id,
      filename: "architecture_notes-v2.md",
      size: 0,
      rawText: "",
    });

    expect(doc.title).toBe("architecture notes v2");
    expect(doc.content).toBe("<p></p>");
  });

  it("imports .txt files as escaped <p> paragraphs", async () => {
    const { importService } = buildServices();

    const txt = "First <script>alert(1)</script> line\nSecond line\n\nNew paragraph";
    const doc = await importService.importFile({
      userId: TEST_USERS.amir.id,
      filename: "meeting-notes.txt",
      size: Buffer.byteLength(txt),
      rawText: txt,
    });

    expect(doc.title).toBe("meeting notes");
    expect(doc.content).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(doc.content).not.toContain("<script>");
    expect(doc.content).toContain("<p>");
  });

  it("rejects unsupported extensions and files over 2MB", async () => {
    const { importService } = buildServices();

    await expect(
      importService.importFile({
        userId: TEST_USERS.amir.id,
        filename: "report.pdf",
        size: 100,
        rawText: "%PDF",
      })
    ).rejects.toThrow(
      "Unsupported file type. Only .txt and .md files are supported."
    );

    await expect(
      importService.importFile({
        userId: TEST_USERS.amir.id,
        filename: "spec.docx",
        size: 100,
        rawText: "binary",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      importService.importFile({
        userId: TEST_USERS.amir.id,
        filename: "large.txt",
        size: MAX_IMPORT_FILE_BYTES + 1,
        rawText: "x",
      })
    ).rejects.toThrow("File exceeds maximum allowed size of 2MB.");
  });
});
