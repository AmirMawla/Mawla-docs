import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { sanitizeFilename } from "@/features/export/utils/html-to-markdown";

interface InlineFormat {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
}

function collectTextRuns(node: Node, fmt: InlineFormat = {}): TextRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text) return [];
    return [
      new TextRun({
        text,
        bold: fmt.bold,
        italics: fmt.italics,
        underline: fmt.underline ? {} : undefined,
        strike: fmt.strike,
        font: fmt.code ? "Consolas" : undefined,
      }),
    ];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    return [new TextRun({ text: "", break: 1 })];
  }

  const nextFmt: InlineFormat = {
    ...fmt,
    bold: fmt.bold || tag === "strong" || tag === "b",
    italics: fmt.italics || tag === "em" || tag === "i",
    underline: fmt.underline || tag === "u",
    strike: fmt.strike || tag === "s" || tag === "del",
    code: fmt.code || tag === "code",
  };

  // Deleted suggestion text should not appear as accepted prose in DOCX output
  if (
    tag === "span" &&
    el.getAttribute("data-suggestion-type") === "del"
  ) {
    return [];
  }

  const runs: TextRun[] = [];
  for (const child of Array.from(el.childNodes)) {
    runs.push(...collectTextRuns(child, nextFmt));
  }
  return runs;
}

function convertElementToDocxChildren(
  element: Element
): Array<Paragraph | Table> {
  const tag = element.tagName.toLowerCase();

  if (tag === "h1" || tag === "h2" || tag === "h3") {
    const heading =
      tag === "h1"
        ? HeadingLevel.HEADING_1
        : tag === "h2"
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3;
    return [
      new Paragraph({
        heading,
        children: collectTextRuns(element),
        spacing: { before: 220, after: 100 },
      }),
    ];
  }

  if (tag === "ul" || tag === "ol") {
    const ordered = tag === "ol";
    const items = Array.from(element.children).filter(
      (c) => c.tagName.toLowerCase() === "li"
    );
    return items.map((li, idx) => {
      const prefix = ordered ? `${idx + 1}. ` : "• ";
      return new Paragraph({
        children: [new TextRun({ text: prefix }), ...collectTextRuns(li)],
        indent: { left: 360 },
        spacing: { after: 80 },
      });
    });
  }

  if (tag === "blockquote" || tag === "aside") {
    return [
      new Paragraph({
        children: collectTextRuns(element, { italics: tag === "blockquote" }),
        indent: { left: 420 },
        border: {
          left: { color: "0F766E", size: 12, space: 8, style: BorderStyle.SINGLE },
        },
        spacing: { before: 120, after: 120 },
      }),
    ];
  }

  if (tag === "pre") {
    const codeLines = (element.textContent ?? "").split("\n");
    return codeLines.map(
      (line) =>
        new Paragraph({
          children: [new TextRun({ text: line || " ", font: "Consolas", size: 20 })],
          shading: { fill: "F1F5F9" },
          spacing: { after: 40 },
        })
    );
  }

  if (tag === "table") {
    const rowEls = Array.from(element.querySelectorAll("tr"));
    if (rowEls.length === 0) return [];
    const rows = rowEls.map((tr) => {
      const cellEls = Array.from(tr.children).filter(
        (c) => c.tagName.toLowerCase() === "th" || c.tagName.toLowerCase() === "td"
      );
      return new TableRow({
        children: cellEls.map(
          (cell) =>
            new TableCell({
              width: { size: Math.floor(100 / Math.max(1, cellEls.length)), type: WidthType.PERCENTAGE },
              shading:
                cell.tagName.toLowerCase() === "th"
                  ? { fill: "F1F5F9" }
                  : undefined,
              children: [
                new Paragraph({
                  children: collectTextRuns(cell, {
                    bold: cell.tagName.toLowerCase() === "th",
                  }),
                }),
              ],
            })
        ),
      });
    });
    return [new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } })];
  }

  if (tag === "hr") {
    return [
      new Paragraph({
        border: {
          bottom: { color: "CBD5E1", size: 6, space: 4, style: BorderStyle.SINGLE },
        },
        spacing: { before: 120, after: 120 },
      }),
    ];
  }

  const runs = collectTextRuns(element);
  if (runs.length === 0) {
    return [new Paragraph({ text: "", spacing: { after: 100 } })];
  }
  return [
    new Paragraph({
      children: runs,
      spacing: { after: 120 },
    }),
  ];
}

export function buildDocxDocument(html: string, title: string): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "<p></p>", "text/html");
  const safeTitle = title.trim() || "Untitled Document";

  const children: Array<Paragraph | Table> = [];
  const topElements = Array.from(doc.body.children);
  const firstTag = topElements[0]?.tagName.toLowerCase();

  if (firstTag !== "h1") {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: safeTitle, bold: true })],
        spacing: { after: 180 },
      })
    );
  }

  for (const el of topElements) {
    children.push(...convertElementToDocxChildren(el));
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: "" }));
  }

  return new Document({
    title: safeTitle,
    sections: [{ children }],
  });
}

export async function buildDocumentDocxBlob(
  html: string,
  title: string
): Promise<Blob> {
  const doc = buildDocxDocument(html, title);
  return Packer.toBlob(doc);
}

export async function downloadDocxFile(
  html: string,
  title: string
): Promise<string> {
  const filename = `${sanitizeFilename(title)}.docx`;
  const blob = await buildDocumentDocxBlob(html, title);
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
