import TurndownService from "turndown";

export function sanitizeFilename(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(/[^a-zA-Z0-9\s\-_]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();

  return cleaned || "document";
}

function createTurndown(): TurndownService {
  const service = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    hr: "---",
    emDelimiter: "*",
    strongDelimiter: "**",
  });

  service.addRule("underline", {
    filter: ["u"],
    replacement(content) {
      return `<u>${content}</u>`;
    },
  });

  // Tiptap wraps list item content in <p>; collapse single paragraph inside <li>
  service.addRule("listItemParagraph", {
    filter(node) {
      return (
        node.nodeName === "P" &&
        node.parentNode !== null &&
        node.parentNode.nodeName === "LI"
      );
    },
    replacement(content, node) {
      const hasNextSibling = node.nextSibling !== null;
      return hasNextSibling ? `${content}\n` : content;
    },
  });

  return service;
}

export function convertHtmlToMarkdown(html: string, title: string): string {
  const turndown = createTurndown();
  const bodyMarkdown = turndown.turndown(html || "").trim();
  const safeTitle = title.trim() || "Untitled Document";

  const startsWithH1 = /^#\s+/m.test(bodyMarkdown.split("\n")[0] ?? "");
  if (startsWithH1) {
    return bodyMarkdown ? `${bodyMarkdown}\n` : `# ${safeTitle}\n`;
  }

  return bodyMarkdown ? `# ${safeTitle}\n\n${bodyMarkdown}\n` : `# ${safeTitle}\n`;
}

export function downloadMarkdownFile(html: string, title: string): string {
  const markdown = convertHtmlToMarkdown(html, title);
  const filename = `${sanitizeFilename(title)}.md`;
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}
