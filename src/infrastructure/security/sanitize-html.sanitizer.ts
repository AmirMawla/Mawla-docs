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
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "br",
  "code",
  "pre",
  "img",
];

const ALLOWED_IMAGE_ALIGNS = new Set(["left", "center", "right"]);
const SAFE_WIDTH_PATTERN = /^\d{1,4}(?:%|px)$/;

export class SanitizeHtmlContentSanitizer implements IContentSanitizer {
  sanitize(html: string): string {
    const cleaned = sanitizeHtml(html, {
      allowedTags: ALLOWED_TIPTAP_TAGS,
      allowedAttributes: {
        img: ["src", "alt", "title", "data-width", "data-align"],
      },
      allowedSchemes: ["http", "https"],
      allowedSchemesByTag: {
        img: ["http", "https"],
      },
      transformTags: {
        img: (tagName, attribs) => {
          const next: Record<string, string> = {};
          if (attribs.src) next.src = attribs.src;
          if (attribs.alt) next.alt = attribs.alt;
          if (attribs.title) next.title = attribs.title;
          if (attribs["data-width"] && SAFE_WIDTH_PATTERN.test(attribs["data-width"].trim())) {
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
      },
      disallowedTagsMode: "discard",
    }).trim();

    return cleaned || "<p></p>";
  }
}
