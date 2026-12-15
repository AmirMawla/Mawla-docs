import { sanitizeFilename } from "@/features/export/utils/html-to-markdown";

export function escapeHtmlText(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildStandaloneHtmlDocument(
  title: string,
  bodyHtml: string
): string {
  const safeTitle = title.trim() || "Untitled Document";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtmlText(safeTitle)}</title>
  <style>
    :root { color-scheme: light; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 2.5rem 1.25rem;
      line-height: 1.65;
    }
    main {
      max-width: 816px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 3.5rem 4rem;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }
    h1, h2, h3 { line-height: 1.25; margin-top: 1.5em; margin-bottom: 0.5em; }
    h1:first-child { margin-top: 0; }
    table { width: 100%; border-collapse: collapse; margin: 1.25rem 0; }
    th, td { border: 1px solid #cbd5e1; padding: 0.55rem 0.75rem; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    pre { background: #0f172a; color: #f8fafc; padding: 1rem; border-radius: 8px; overflow-x: auto; }
    blockquote { border-left: 3px solid #0f766e; margin: 1rem 0; padding: 0.25rem 1rem; color: #475569; }
    img { max-width: 100%; height: auto; border-radius: 6px; }
    aside[data-callout] { padding: 0.85rem 1rem; border-radius: 8px; background: #f0fdfa; border-left: 4px solid #0f766e; margin: 1rem 0; }
  </style>
</head>
<body>
  <main>
    ${bodyHtml || "<p></p>"}
  </main>
</body>
</html>
`;
}

export function downloadHtmlFile(html: string, title: string): string {
  const filename = `${sanitizeFilename(title)}.html`;
  const payload = buildStandaloneHtmlDocument(title, html);
  const blob = new Blob([payload], { type: "text/html;charset=utf-8" });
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
