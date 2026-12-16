import sanitizeHtml from "sanitize-html";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";

const ALLOWED_TIPTAP_TAGS = [
  "p",
  "h1",
  "h2",
  "h3",
  "strong",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "br",
  "code",
  "pre",
  "img",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
  "mark",
  "span",
  "sub",
  "sup",
  "a",
  "aside",
  "div",
  "details",
  "summary",
  "label",
  "input",
];

const ALLOWED_IMAGE_ALIGNS = new Set(["left", "center", "right"]);
const ALLOWED_CALLOUT_VARIANTS = new Set(["info", "tip", "warning", "danger"]);
const ALLOWED_TABLE_ALIGNS = new Set(["left", "center", "right"]);
const ALLOWED_TABLE_BORDERS = new Set(["all", "horizontal", "minimal"]);
const ALLOWED_TABLE_DENSITY = new Set(["compact", "normal", "relaxed"]);
const ALLOWED_CELL_VALIGNS = new Set(["top", "middle", "bottom"]);
const SAFE_WIDTH_PATTERN = /^\d{1,4}(?:%|px)$/;
const SAFE_COLOR_PATTERN =
  /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/;
const SAFE_ALIGN_STYLE_PATTERN = /^text-align:\s*(left|center|right|justify)\s*;?$/i;
const SAFE_COLOR_STYLE_PATTERN =
  /^(?:color|background-color):\s*(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))\s*;?$/i;

function filterSafeClass(rawClass: string | undefined, allowedPrefixes: string[]): string | undefined {
  if (!rawClass) return undefined;
  const safe = rawClass
    .split(/\s+/)
    .filter((token) =>
      allowedPrefixes.some((prefix) => token.startsWith(prefix))
    );
  return safe.length > 0 ? safe.join(" ") : undefined;
}

export class SanitizeHtmlContentSanitizer implements IContentSanitizer {
  sanitize(html: string): string {
    const cleaned = sanitizeHtml(html, {
      allowedTags: ALLOWED_TIPTAP_TAGS,
      allowedAttributes: {
        img: ["src", "alt", "title", "data-width", "data-align"],
        a: ["href", "target", "rel", "id", "data-bookmark-id", "data-bookmark-label", "class", "title"],
        p: ["style"],
        h1: ["style"],
        h2: ["style"],
        h3: ["style"],
        span: [
          "style",
          "data-math-inline",
          "data-latex",
          "data-comment-id",
          "data-suggestion-id",
          "data-suggestion-type",
          "data-suggestion-author",
          "data-suggestion-author-id",
          "class",
        ],
        mark: ["data-color", "style"],
        code: ["class"],
        pre: ["class"],
        aside: ["data-callout", "class"],
        div: ["data-callout", "data-toggle", "data-summary", "data-open", "data-math-block", "data-latex", "class"],
        details: ["open", "data-toggle", "data-summary", "class"],
        table: [
          "class",
          "style",
          "data-table-width",
          "data-table-align",
          "data-table-borders",
          "data-table-density",
          "data-table-striped",
        ],
        col: ["style", "width"],
        th: ["colspan", "rowspan", "colwidth", "data-bg", "data-valign", "style"],
        td: ["colspan", "rowspan", "colwidth", "data-bg", "data-valign", "style"],
        ul: ["data-type", "class"],
        li: ["data-type", "data-checked"],
        input: ["type", "checked"],
        sup: ["data-footnote-id", "data-footnote-number", "data-footnote-note", "title", "class"],
      },
      allowedSchemes: ["http", "https", "mailto"],
      allowedSchemesByTag: {
        img: ["http", "https"],
        a: ["http", "https", "mailto"],
      },
      allowProtocolRelative: false,
      transformTags: {
        img: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.src) next.src = attribs.src;
          if (attribs.alt) next.alt = attribs.alt;
          if (attribs.title) next.title = attribs.title;
          if (
            attribs["data-width"] &&
            SAFE_WIDTH_PATTERN.test(attribs["data-width"].trim())
          ) {
            next["data-width"] = attribs["data-width"].trim();
          }
          if (
            attribs["data-align"] &&
            ALLOWED_IMAGE_ALIGNS.has(attribs["data-align"].trim().toLowerCase())
          ) {
            next["data-align"] = attribs["data-align"].trim().toLowerCase();
          }
          return { tagName, attribs: next };
        },
        a: (tagName, attribs) => {
          const next: Record<string, string> = {};
          const href = attribs.href?.trim();
          if (href) {
            if (href.startsWith("#bm-") || /^(https?:\/\/|mailto:)/i.test(href)) {
              next.href = href;
              if (!href.startsWith("#")) {
                next.target = "_blank";
                next.rel = "noopener noreferrer nofollow";
              }
            }
          }
          if (attribs.id && /^bm-[a-z0-9-]+$/i.test(attribs.id)) {
            next.id = attribs.id;
          }
          if (attribs["data-bookmark-id"] && /^bm-[a-z0-9-]+$/i.test(attribs["data-bookmark-id"])) {
            next["data-bookmark-id"] = attribs["data-bookmark-id"];
          }
          if (attribs["data-bookmark-label"]) {
            next["data-bookmark-label"] = attribs["data-bookmark-label"];
          }
          if (attribs.title) next.title = attribs.title;
          const cls = filterSafeClass(attribs.class, ["mawlio-"]);
          if (cls) next.class = cls;
          return { tagName, attribs: next };
        },
        p: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.style && SAFE_ALIGN_STYLE_PATTERN.test(attribs.style.trim())) {
            next.style = attribs.style.trim();
          }
          return { tagName, attribs: next };
        },
        h1: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.style && SAFE_ALIGN_STYLE_PATTERN.test(attribs.style.trim())) {
            next.style = attribs.style.trim();
          }
          return { tagName, attribs: next };
        },
        h2: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.style && SAFE_ALIGN_STYLE_PATTERN.test(attribs.style.trim())) {
            next.style = attribs.style.trim();
          }
          return { tagName, attribs: next };
        },
        h3: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.style && SAFE_ALIGN_STYLE_PATTERN.test(attribs.style.trim())) {
            next.style = attribs.style.trim();
          }
          return { tagName, attribs: next };
        },
        span: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.style && SAFE_COLOR_STYLE_PATTERN.test(attribs.style.trim())) {
            next.style = attribs.style.trim();
          }
          if (attribs["data-math-inline"]) {
            next["data-math-inline"] = "true";
          }
          if (attribs["data-latex"] !== undefined) {
            next["data-latex"] = attribs["data-latex"];
          }
          if (
            attribs["data-comment-id"] &&
            /^[a-zA-Z0-9_-]{3,64}$/.test(attribs["data-comment-id"].trim())
          ) {
            next["data-comment-id"] = attribs["data-comment-id"].trim();
          }
          if (
            attribs["data-suggestion-id"] &&
            /^[a-zA-Z0-9_-]{3,64}$/.test(attribs["data-suggestion-id"].trim())
          ) {
            next["data-suggestion-id"] = attribs["data-suggestion-id"].trim();
            next["data-suggestion-type"] =
              attribs["data-suggestion-type"] === "del" ? "del" : "ins";
            if (attribs["data-suggestion-author"]) {
              next["data-suggestion-author"] =
                attribs["data-suggestion-author"].slice(0, 80);
            }
            if (attribs["data-suggestion-author-id"]) {
              next["data-suggestion-author-id"] =
                attribs["data-suggestion-author-id"].slice(0, 64);
            }
          }
          const cls = filterSafeClass(attribs.class, ["mawlio-"]);
          if (cls) next.class = cls;
          return { tagName, attribs: next };
        },
        mark: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs["data-color"] && SAFE_COLOR_PATTERN.test(attribs["data-color"].trim())) {
            next["data-color"] = attribs["data-color"].trim();
          }
          if (attribs.style && SAFE_COLOR_STYLE_PATTERN.test(attribs.style.trim())) {
            next.style = attribs.style.trim();
          }
          return { tagName, attribs: next };
        },
        aside: (tagName, attribs) => {
          const next: Record<string, string> = {};
          const rawVariant = attribs["data-callout"]?.trim().toLowerCase() ?? "info";
          next["data-callout"] = ALLOWED_CALLOUT_VARIANTS.has(rawVariant)
            ? rawVariant
            : "info";
          next.class = `mawlio-callout mawlio-callout--${next["data-callout"]}`;
          return { tagName, attribs: next };
        },
        div: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs["data-callout"]) {
            const rawVariant = attribs["data-callout"].trim().toLowerCase();
            next["data-callout"] = ALLOWED_CALLOUT_VARIANTS.has(rawVariant)
              ? rawVariant
              : "info";
          }
          if (attribs["data-toggle"]) {
            next["data-toggle"] = "true";
            if (attribs["data-summary"]) next["data-summary"] = attribs["data-summary"];
            if (attribs["data-open"]) next["data-open"] = attribs["data-open"] === "false" ? "false" : "true";
          }
          if (attribs["data-math-block"]) {
            next["data-math-block"] = "true";
            if (attribs["data-latex"] !== undefined) next["data-latex"] = attribs["data-latex"];
          }
          const cls = filterSafeClass(attribs.class, ["mawlio-"]);
          if (cls) next.class = cls;
          return { tagName, attribs: next };
        },
        table: (tagName, attribs) => {
          const next: Record<string, string> = {};
          const cls = filterSafeClass(attribs.class, ["mawlio-"]);
          if (cls) next.class = cls;
          if (
            attribs["data-table-width"] &&
            SAFE_WIDTH_PATTERN.test(attribs["data-table-width"].trim())
          ) {
            const w = attribs["data-table-width"].trim();
            next["data-table-width"] = w;
            next.style = `width: ${w};`;
          }
          if (
            attribs["data-table-align"] &&
            ALLOWED_TABLE_ALIGNS.has(attribs["data-table-align"].trim())
          ) {
            next["data-table-align"] = attribs["data-table-align"].trim();
          }
          if (
            attribs["data-table-borders"] &&
            ALLOWED_TABLE_BORDERS.has(attribs["data-table-borders"].trim())
          ) {
            next["data-table-borders"] = attribs["data-table-borders"].trim();
          }
          if (
            attribs["data-table-density"] &&
            ALLOWED_TABLE_DENSITY.has(attribs["data-table-density"].trim())
          ) {
            next["data-table-density"] = attribs["data-table-density"].trim();
          }
          if (attribs["data-table-striped"] === "true") {
            next["data-table-striped"] = "true";
          }
          return { tagName, attribs: next };
        },
        th: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.colspan && /^\d+$/.test(attribs.colspan)) next.colspan = attribs.colspan;
          if (attribs.rowspan && /^\d+$/.test(attribs.rowspan)) next.rowspan = attribs.rowspan;
          if (attribs.colwidth) next.colwidth = attribs.colwidth;
          const styles: string[] = [];
          if (attribs["data-bg"] && SAFE_COLOR_PATTERN.test(attribs["data-bg"].trim())) {
            next["data-bg"] = attribs["data-bg"].trim();
            styles.push(`background-color: ${next["data-bg"]}`);
          }
          if (
            attribs["data-valign"] &&
            ALLOWED_CELL_VALIGNS.has(attribs["data-valign"].trim())
          ) {
            next["data-valign"] = attribs["data-valign"].trim();
            styles.push(`vertical-align: ${next["data-valign"]}`);
          }
          if (styles.length > 0) next.style = `${styles.join("; ")};`;
          return { tagName, attribs: next };
        },
        td: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.colspan && /^\d+$/.test(attribs.colspan)) next.colspan = attribs.colspan;
          if (attribs.rowspan && /^\d+$/.test(attribs.rowspan)) next.rowspan = attribs.rowspan;
          if (attribs.colwidth) next.colwidth = attribs.colwidth;
          const styles: string[] = [];
          if (attribs["data-bg"] && SAFE_COLOR_PATTERN.test(attribs["data-bg"].trim())) {
            next["data-bg"] = attribs["data-bg"].trim();
            styles.push(`background-color: ${next["data-bg"]}`);
          }
          if (
            attribs["data-valign"] &&
            ALLOWED_CELL_VALIGNS.has(attribs["data-valign"].trim())
          ) {
            next["data-valign"] = attribs["data-valign"].trim();
            styles.push(`vertical-align: ${next["data-valign"]}`);
          }
          if (styles.length > 0) next.style = `${styles.join("; ")};`;
          return { tagName, attribs: next };
        },
        input: (tagName, attribs) => {
          if (attribs.type !== "checkbox") {
            return { tagName: "span", attribs: {} };
          }
          const next: Record<string, string> = { type: "checkbox" };
          if (attribs.checked !== undefined) next.checked = "checked";
          return { tagName, attribs: next };
        },
        code: (tagName, attribs) => {
          const next: Record<string, string> = {};
          const cls = filterSafeClass(attribs.class, ["language-"]);
          if (cls) next.class = cls;
          return { tagName, attribs: next };
        },
      },
      disallowedTagsMode: "discard",
    }).trim();

    return cleaned || "<p></p>";
  }
}
