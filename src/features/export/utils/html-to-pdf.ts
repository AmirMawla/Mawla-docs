import { jsPDF } from "jspdf";
import { sanitizeFilename } from "@/features/export/utils/html-to-markdown";

const PAGE_WIDTH_PT = 612; // 8.5 in * 72 pt/in (US Letter, matches Google Docs)
const PAGE_HEIGHT_PT = 792; // 11 in * 72 pt/in
const MARGIN_PT = 72; // 1 in margin
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - MARGIN_PT * 2;
const BOTTOM_LIMIT_PT = PAGE_HEIGHT_PT - MARGIN_PT;

export interface PdfInlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
}

export type PdfBlock =
  | { kind: "heading"; level: 1 | 2 | 3; spans: PdfInlineSpan[] }
  | { kind: "paragraph"; spans: PdfInlineSpan[] }
  | {
      kind: "list-item";
      ordered: boolean;
      index: number;
      depth: number;
      spans: PdfInlineSpan[];
    }
  | { kind: "blockquote"; spans: PdfInlineSpan[] }
  | { kind: "codeblock"; text: string }
  | { kind: "hr" };

interface InlineStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
}

function collectInlineSpans(node: Node, style: InlineStyle = {}): PdfInlineSpan[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = (node.textContent ?? "").replace(/\s+/g, " ");
    return raw ? [{ text: raw, ...style }] : [];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    return [{ text: "\n", ...style }];
  }

  const nextStyle: InlineStyle = {
    bold: style.bold || tag === "strong" || tag === "b",
    italic: style.italic || tag === "em" || tag === "i",
    underline: style.underline || tag === "u",
    code: style.code || tag === "code",
  };

  const out: PdfInlineSpan[] = [];
  for (const child of Array.from(el.childNodes)) {
    out.push(...collectInlineSpans(child, nextStyle));
  }
  return out;
}

function trimSpans(spans: PdfInlineSpan[]): PdfInlineSpan[] {
  const joined = spans
    .map((s, idx) => {
      let text = s.text;
      if (idx === 0) text = text.replace(/^\s+/, "");
      if (idx === spans.length - 1) text = text.replace(/\s+$/, "");
      return { ...s, text };
    })
    .filter((s) => s.text.length > 0);
  return joined;
}

export function parseHtmlToPdfBlocks(html: string, title: string): PdfBlock[] {
  const blocks: PdfBlock[] = [];
  const doc = new DOMParser().parseFromString(html || "<p></p>", "text/html");

  function walkBlock(node: Node, listDepth = 0) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? "").trim();
      if (text) {
        blocks.push({ kind: "paragraph", spans: [{ text }] });
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (tag === "h1" || tag === "h2" || tag === "h3") {
      const level = Number(tag[1]) as 1 | 2 | 3;
      const spans = trimSpans(collectInlineSpans(el));
      if (spans.length > 0) {
        blocks.push({ kind: "heading", level, spans });
      }
      return;
    }

    if (tag === "p") {
      const spans = trimSpans(collectInlineSpans(el));
      if (spans.length > 0) {
        blocks.push({ kind: "paragraph", spans });
      }
      return;
    }

    if (tag === "blockquote") {
      const spans = trimSpans(collectInlineSpans(el));
      if (spans.length > 0) {
        blocks.push({ kind: "blockquote", spans });
      }
      return;
    }

    if (tag === "pre") {
      const text = (el.textContent ?? "").replace(/\r\n/g, "\n").trimEnd();
      if (text) {
        blocks.push({ kind: "codeblock", text });
      }
      return;
    }

    if (tag === "hr") {
      blocks.push({ kind: "hr" });
      return;
    }

    if (tag === "img") {
      const alt = (el.getAttribute("alt") || "").trim();
      const width = (el.getAttribute("data-width") || "").trim();
      const align = (el.getAttribute("data-align") || "").trim();
      const meta = [width, align].filter(Boolean).join(", ");
      const base = alt ? `[Image: ${alt}` : "[Embedded Image";
      blocks.push({
        kind: "blockquote",
        spans: [{ text: meta ? `${base} (${meta})]` : `${base}]` }],
      });
      return;
    }

    if (tag === "ul" || tag === "ol") {
      const ordered = tag === "ol";
      let itemIndex = 1;
      for (const child of Array.from(el.children)) {
        if (child.tagName.toLowerCase() !== "li") continue;
        const inlineParts: PdfInlineSpan[] = [];
        const nestedLists: Element[] = [];
        for (const liChild of Array.from(child.childNodes)) {
          if (
            liChild.nodeType === Node.ELEMENT_NODE &&
            ["ul", "ol"].includes((liChild as Element).tagName.toLowerCase())
          ) {
            nestedLists.push(liChild as Element);
          } else {
            inlineParts.push(...collectInlineSpans(liChild));
          }
        }
        const cleaned = trimSpans(inlineParts);
        if (cleaned.length > 0) {
          blocks.push({
            kind: "list-item",
            ordered,
            index: itemIndex++,
            depth: listDepth,
            spans: cleaned,
          });
        }
        for (const nested of nestedLists) {
          walkBlock(nested, listDepth + 1);
        }
      }
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walkBlock(child, listDepth);
    }
  }

  for (const child of Array.from(doc.body.childNodes)) {
    walkBlock(child, 0);
  }

  const safeTitle = title.trim() || "Untitled Document";
  const firstBlock = blocks[0];
  const startsWithH1 = firstBlock?.kind === "heading" && firstBlock.level === 1;

  if (!startsWithH1) {
    blocks.unshift({
      kind: "heading",
      level: 1,
      spans: [{ text: safeTitle }],
    });
  }

  return blocks;
}

interface WordToken {
  text: string;
  isSpace: boolean;
  isNewline?: boolean;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
}

function tokenizeSpans(spans: PdfInlineSpan[]): WordToken[] {
  const tokens: WordToken[] = [];
  for (const span of spans) {
    const lines = span.text.split("\n");
    lines.forEach((line, lineIdx) => {
      if (lineIdx > 0) {
        tokens.push({ text: "", isSpace: false, isNewline: true });
      }
      const parts = line.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        tokens.push({
          text: part,
          isSpace: /^\s+$/.test(part),
          bold: span.bold,
          italic: span.italic,
          underline: span.underline,
          code: span.code,
        });
      }
    });
  }
  return tokens;
}

function applyTokenFont(
  pdf: jsPDF,
  token: { bold?: boolean; italic?: boolean; code?: boolean },
  fontSize: number
) {
  pdf.setFontSize(fontSize);
  if (token.code) {
    pdf.setFont("courier", "normal");
    return;
  }
  const style =
    token.bold && token.italic
      ? "bolditalic"
      : token.bold
        ? "bold"
        : token.italic
          ? "italic"
          : "normal";
  pdf.setFont("helvetica", style);
}

export function buildDocumentPdf(html: string, title: string): jsPDF {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "letter",
    compress: true,
  });

  pdf.setProperties({
    title: title.trim() || "Untitled Document",
    creator: "Ajaia Docs",
  });

  const blocks = parseHtmlToPdfBlocks(html, title);
  let y = MARGIN_PT;

  const ensureSpace = (neededPt: number) => {
    if (y + neededPt > BOTTOM_LIMIT_PT) {
      pdf.addPage("letter", "portrait");
      y = MARGIN_PT;
    }
  };

  const renderWrappedSpans = (
    spans: PdfInlineSpan[],
    options: {
      x: number;
      maxWidth: number;
      fontSize: number;
      lineHeight: number;
      color: [number, number, number];
      forceBold?: boolean;
      forceItalic?: boolean;
      prefix?: string;
    }
  ) => {
    const tokens = tokenizeSpans(spans);
    const lines: WordToken[][] = [];
    let currentLine: WordToken[] = [];
    let currentWidth = 0;

    for (const rawToken of tokens) {
      if (rawToken.isNewline) {
        lines.push(currentLine);
        currentLine = [];
        currentWidth = 0;
        continue;
      }

      const token: WordToken = {
        ...rawToken,
        bold: options.forceBold || rawToken.bold,
        italic: options.forceItalic || rawToken.italic,
      };

      applyTokenFont(pdf, token, options.fontSize);
      const tokenWidth = pdf.getTextWidth(token.text);

      if (currentLine.length === 0 && token.isSpace) {
        continue;
      }

      if (currentWidth + tokenWidth > options.maxWidth && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = token.isSpace ? [] : [token];
        currentWidth = token.isSpace ? 0 : tokenWidth;
      } else {
        currentLine.push(token);
        currentWidth += tokenWidth;
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    if (lines.length === 0) return;

    lines.forEach((lineTokens, lineIdx) => {
      ensureSpace(options.lineHeight);
      const baselineY = y + options.fontSize;

      if (lineIdx === 0 && options.prefix) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(options.fontSize);
        pdf.setTextColor(...options.color);
        pdf.text(options.prefix, options.x - 16, baselineY);
      }

      let cursorX = options.x;
      for (const token of lineTokens) {
        applyTokenFont(pdf, token, options.fontSize);
        const width = pdf.getTextWidth(token.text);

        if (token.code && !token.isSpace) {
          pdf.setFillColor(241, 245, 249);
          pdf.roundedRect(
            cursorX - 2,
            baselineY - options.fontSize + 1,
            width + 4,
            options.fontSize + 2,
            2,
            2,
            "F"
          );
        }

        pdf.setTextColor(...options.color);
        pdf.text(token.text, cursorX, baselineY);

        if (token.underline && !token.isSpace) {
          pdf.setDrawColor(...options.color);
          pdf.setLineWidth(0.7);
          pdf.line(cursorX, baselineY + 2, cursorX + width, baselineY + 2);
        }

        cursorX += width;
      }

      y += options.lineHeight;
    });
  };

  blocks.forEach((block, idx) => {
    if (block.kind === "heading") {
      const size = block.level === 1 ? 22 : block.level === 2 ? 16 : 13;
      const lineHeight = size * 1.32;
      if (idx > 0) y += block.level === 1 ? 10 : 8;
      ensureSpace(lineHeight);

      renderWrappedSpans(block.spans, {
        x: MARGIN_PT,
        maxWidth: CONTENT_WIDTH_PT,
        fontSize: size,
        lineHeight,
        color: [22, 27, 38],
        forceBold: true,
      });
      y += block.level === 1 ? 8 : 5;
      return;
    }

    if (block.kind === "paragraph") {
      renderWrappedSpans(block.spans, {
        x: MARGIN_PT,
        maxWidth: CONTENT_WIDTH_PT,
        fontSize: 11,
        lineHeight: 17.5,
        color: [31, 41, 55],
      });
      y += 6;
      return;
    }

    if (block.kind === "list-item") {
      const indent = 22 + block.depth * 18;
      const prefix = block.ordered ? `${block.index}.` : "•";
      renderWrappedSpans(block.spans, {
        x: MARGIN_PT + indent,
        maxWidth: CONTENT_WIDTH_PT - indent,
        fontSize: 11,
        lineHeight: 17,
        color: [31, 41, 55],
        prefix,
      });
      y += 3;
      return;
    }

    if (block.kind === "blockquote") {
      const startPage = pdf.getNumberOfPages();
      const startY = y;
      renderWrappedSpans(block.spans, {
        x: MARGIN_PT + 14,
        maxWidth: CONTENT_WIDTH_PT - 14,
        fontSize: 11,
        lineHeight: 17,
        color: [82, 91, 108],
        forceItalic: true,
      });
      if (pdf.getNumberOfPages() === startPage && y > startY) {
        pdf.setDrawColor(79, 70, 229);
        pdf.setLineWidth(2.2);
        pdf.line(MARGIN_PT + 4, startY + 2, MARGIN_PT + 4, y - 2);
      }
      y += 7;
      return;
    }

    if (block.kind === "codeblock") {
      const codeLines = pdf.splitTextToSize(
        block.text,
        CONTENT_WIDTH_PT - 16
      ) as string[];
      const boxHeight = codeLines.length * 14 + 14;
      ensureSpace(Math.min(boxHeight, 140));
      pdf.setFillColor(241, 245, 249);
      pdf.roundedRect(MARGIN_PT, y, CONTENT_WIDTH_PT, boxHeight, 4, 4, "F");
      pdf.setFont("courier", "normal");
      pdf.setFontSize(9.5);
      pdf.setTextColor(30, 41, 59);
      let codeY = y + 15;
      for (const line of codeLines) {
        if (codeY > BOTTOM_LIMIT_PT) {
          pdf.addPage("letter", "portrait");
          codeY = MARGIN_PT + 12;
        }
        pdf.text(line, MARGIN_PT + 8, codeY);
        codeY += 14;
      }
      y = codeY + 6;
      return;
    }

    if (block.kind === "hr") {
      ensureSpace(16);
      pdf.setDrawColor(219, 226, 236);
      pdf.setLineWidth(0.8);
      pdf.line(MARGIN_PT, y + 6, PAGE_WIDTH_PT - MARGIN_PT, y + 6);
      y += 16;
    }
  });

  const totalPages = pdf.getNumberOfPages();
  if (totalPages > 1) {
    for (let p = 1; p <= totalPages; p += 1) {
      pdf.setPage(p);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(130, 140, 158);
      pdf.text(
        `Page ${p} of ${totalPages}`,
        PAGE_WIDTH_PT - MARGIN_PT,
        PAGE_HEIGHT_PT - 36,
        { align: "right" }
      );
    }
  }

  return pdf;
}

export function downloadPdfFile(html: string, title: string): string {
  const filename = `${sanitizeFilename(title)}.pdf`;
  const pdf = buildDocumentPdf(html, title);
  pdf.save(filename);
  return filename;
}

