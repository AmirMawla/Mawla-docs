import type * as awarenessProtocol from "y-protocols/awareness";
import type * as Y from "yjs";
import type { AnyExtension } from "@tiptap/core";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";
import { BookmarkNode } from "@/lib/tiptap/bookmark-extension";
import { CalloutNode } from "@/lib/tiptap/callout-extension";
import { CommentHighlight } from "@/lib/tiptap/comment-highlight-extension";
import { FootnoteNode } from "@/lib/tiptap/footnote-extension";
import { mawlioLowlight } from "@/lib/tiptap/lowlight-instance";
import { MathBlock, MathInline } from "@/lib/tiptap/math-extension";
import { PaginationExtension } from "@/lib/tiptap/pagination-extension";
import { SearchReplaceExtension } from "@/lib/tiptap/search-replace-extension";
import { SuggestingExtension } from "@/lib/tiptap/suggestion-extension";
import { ToggleBlock } from "@/lib/tiptap/toggle-extension";

export type DocumentImageAlign = "left" | "center" | "right";

const SAFE_COLOR_PATTERN =
  /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/;
const SAFE_TABLE_WIDTH_PATTERN = /^\d{1,4}(?:%|px)$/;
const ALLOWED_TABLE_ALIGNS = new Set(["left", "center", "right"]);
const ALLOWED_TABLE_BORDERS = new Set(["all", "horizontal", "minimal"]);
const ALLOWED_TABLE_DENSITY = new Set(["compact", "normal", "relaxed"]);
const ALLOWED_CELL_VALIGNS = new Set(["top", "middle", "bottom"]);

export const ConfiguredTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableWidth: {
        default: "100%",
        parseHTML: (element) => {
          const raw = element.getAttribute("data-table-width");
          return raw && SAFE_TABLE_WIDTH_PATTERN.test(raw.trim())
            ? raw.trim()
            : "100%";
        },
        renderHTML: (attributes) => {
          const w =
            typeof attributes.tableWidth === "string" &&
            SAFE_TABLE_WIDTH_PATTERN.test(attributes.tableWidth.trim())
              ? attributes.tableWidth.trim()
              : "100%";
          return {
            "data-table-width": w,
            style: `width: ${w};`,
          };
        },
      },
      tableAlign: {
        default: "left",
        parseHTML: (element) => {
          const raw = element.getAttribute("data-table-align");
          return raw && ALLOWED_TABLE_ALIGNS.has(raw) ? raw : "left";
        },
        renderHTML: (attributes) => {
          const align =
            typeof attributes.tableAlign === "string" &&
            ALLOWED_TABLE_ALIGNS.has(attributes.tableAlign)
              ? attributes.tableAlign
              : "left";
          return { "data-table-align": align };
        },
      },
      borderStyle: {
        default: "all",
        parseHTML: (element) => {
          const raw = element.getAttribute("data-table-borders");
          return raw && ALLOWED_TABLE_BORDERS.has(raw) ? raw : "all";
        },
        renderHTML: (attributes) => {
          const borderStyle =
            typeof attributes.borderStyle === "string" &&
            ALLOWED_TABLE_BORDERS.has(attributes.borderStyle)
              ? attributes.borderStyle
              : "all";
          return { "data-table-borders": borderStyle };
        },
      },
      density: {
        default: "normal",
        parseHTML: (element) => {
          const raw = element.getAttribute("data-table-density");
          return raw && ALLOWED_TABLE_DENSITY.has(raw) ? raw : "normal";
        },
        renderHTML: (attributes) => {
          const density =
            typeof attributes.density === "string" &&
            ALLOWED_TABLE_DENSITY.has(attributes.density)
              ? attributes.density
              : "normal";
          return { "data-table-density": density };
        },
      },
      striped: {
        default: false,
        parseHTML: (element) =>
          element.getAttribute("data-table-striped") === "true",
        renderHTML: (attributes) =>
          attributes.striped ? { "data-table-striped": "true" } : {},
      },
    };
  },
});

function addCellBackgroundAttribute<T extends typeof TableCell | typeof TableHeader>(
  BaseNode: T
) {
  return BaseNode.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        backgroundColor: {
          default: null,
          parseHTML: (element) => {
            const bg =
              element.getAttribute("data-bg") ||
              element.style.backgroundColor ||
              null;
            return bg && SAFE_COLOR_PATTERN.test(bg.trim()) ? bg.trim() : null;
          },
          renderHTML: (attributes) => {
            const bg =
              typeof attributes.backgroundColor === "string"
                ? attributes.backgroundColor.trim()
                : "";
            if (!bg || !SAFE_COLOR_PATTERN.test(bg)) {
              return {};
            }
            return {
              "data-bg": bg,
              style: `background-color: ${bg};`,
            };
          },
        },
        verticalAlign: {
          default: "top",
          parseHTML: (element) => {
            const va =
              element.getAttribute("data-valign") ||
              element.style.verticalAlign ||
              "top";
            return ALLOWED_CELL_VALIGNS.has(va.trim()) ? va.trim() : "top";
          },
          renderHTML: (attributes) => {
            const va =
              typeof attributes.verticalAlign === "string" &&
              ALLOWED_CELL_VALIGNS.has(attributes.verticalAlign)
                ? attributes.verticalAlign
                : "top";
            if (va === "top") return {};
            return {
              "data-valign": va,
              style: `vertical-align: ${va};`,
            };
          },
        },
      };
    },
  });
}

export const ShadedTableCell = addCellBackgroundAttribute(TableCell);
export const ShadedTableHeader = addCellBackgroundAttribute(TableHeader);

export const ConfiguredCodeBlockLowlight = CodeBlockLowlight.configure({
  lowlight: mawlioLowlight,
  defaultLanguage: "plaintext",
  HTMLAttributes: {
    class: "mawlio-code-block",
  },
});

export const ResizableImageExtension = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: "100%",
        parseHTML: (element) =>
          element.getAttribute("data-width") ||
          element.getAttribute("width") ||
          "100%",
        renderHTML: (attributes) => {
          const width =
            typeof attributes.width === "string" &&
            /^\d{1,4}(?:%|px)$/.test(attributes.width.trim())
              ? attributes.width.trim()
              : "100%";
          return {
            "data-width": width,
            style: `width: ${width};`,
          };
        },
      },
      align: {
        default: "center" as DocumentImageAlign,
        parseHTML: (element) => {
          const raw = element.getAttribute("data-align");
          if (raw === "left" || raw === "center" || raw === "right") {
            return raw;
          }
          return "center";
        },
        renderHTML: (attributes) => {
          const align =
            attributes.align === "left" ||
            attributes.align === "center" ||
            attributes.align === "right"
              ? attributes.align
              : "center";
          return {
            "data-align": align,
          };
        },
      },
    };
  },
});

export interface CollaborationExtensionUser {
  id: string;
  name: string;
  color: string;
  image?: string | null;
}

export interface CreateEditorExtensionsOptions {
  placeholder?: string;
  imageExtension?: AnyExtension;
  codeBlockExtension?: AnyExtension;
  calloutExtension?: AnyExtension;
  toggleExtension?: AnyExtension;
  mathBlockExtension?: AnyExtension;
  mathInlineExtension?: AnyExtension;
  onPageCountChange?: (pageCount: number) => void;
  collaboration?: {
    doc: Y.Doc;
    provider: { awareness: awarenessProtocol.Awareness };
    user: CollaborationExtensionUser;
  } | null;
}

function isSafeAvatarSrc(src: unknown): src is string {
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  );
}

export function renderCollaboratorCaret(
  user: Record<string, unknown>
): HTMLElement {
  const color = typeof user.color === "string" ? user.color : "#0f766e";
  const name =
    typeof user.name === "string" && user.name.trim()
      ? user.name.trim()
      : "Collaborator";
  const avatarSrc = isSafeAvatarSrc(user.image)
    ? user.image
    : "/avatars/default-user.svg";

  const cursor = document.createElement("span");
  cursor.classList.add("collaboration-carets__caret");
  cursor.style.borderColor = color;
  cursor.title = name;

  const badge = document.createElement("span");
  badge.classList.add("collaboration-carets__badge");
  badge.style.borderColor = color;
  badge.setAttribute("aria-label", name);
  badge.title = name;

  const avatar = document.createElement("img");
  avatar.classList.add("collaboration-carets__avatar");
  avatar.src = avatarSrc;
  avatar.alt = name;
  badge.appendChild(avatar);

  cursor.appendChild(badge);
  return cursor;
}

export function createEditorExtensions(
  placeholderOrOptions:
    | string
    | CreateEditorExtensionsOptions = "Start writing..."
): AnyExtension[] {
  const options: CreateEditorExtensionsOptions =
    typeof placeholderOrOptions === "string"
      ? { placeholder: placeholderOrOptions }
      : placeholderOrOptions;

  const placeholder = options.placeholder ?? "Start writing...";
  const imageExtension =
    options.imageExtension ??
    ResizableImageExtension.configure({
      HTMLAttributes: {
        class: "mawlio-doc-image",
      },
    });
  const codeBlockExtension =
    options.codeBlockExtension ?? ConfiguredCodeBlockLowlight;
  const calloutExtension = options.calloutExtension ?? CalloutNode;
  const toggleExtension = options.toggleExtension ?? ToggleBlock;
  const mathBlockExtension = options.mathBlockExtension ?? MathBlock;
  const mathInlineExtension = options.mathInlineExtension ?? MathInline;

  const collab = options.collaboration;

  const baseExtensions: AnyExtension[] = [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
      codeBlock: false,
      link: false,
      ...(collab ? { undoRedo: false } : {}),
    }),
    codeBlockExtension,
    calloutExtension,
    toggleExtension,
    mathBlockExtension,
    mathInlineExtension,
    BookmarkNode,
    FootnoteNode,
    ConfiguredTable.configure({
      resizable: true,
      cellMinWidth: 60,
      allowTableNodeSelection: true,
      HTMLAttributes: {
        class: "mawlio-table",
      },
    }),
    TableRow,
    ShadedTableHeader,
    ShadedTableCell,
    TaskList.configure({
      HTMLAttributes: {
        class: "mawlio-task-list",
      },
    }),
    TaskItem.configure({
      nested: true,
    }),
    TextAlign.configure({
      types: ["heading", "paragraph"],
    }),
    TextStyle,
    Color,
    Highlight.configure({
      multicolor: true,
    }),
    Subscript,
    Superscript,
    CommentHighlight,
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      validate: (href) =>
        /^(https?:\/\/|mailto:|#)/i.test(href.trim()),
      HTMLAttributes: {
        class: "mawlio-link",
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      },
    }),
    imageExtension,
    Placeholder.configure({
      placeholder,
    }),
    PaginationExtension.configure({
      enabled: true,
      onPageCountChange: options.onPageCountChange,
    }),
    SearchReplaceExtension,
    SuggestingExtension,
  ];

  if (collab) {
    baseExtensions.push(
      Collaboration.configure({
        document: collab.doc,
      }),
      CollaborationCaret.configure({
        provider: collab.provider,
        user: collab.user,
        render: renderCollaboratorCaret,
        selectionRender: (user) => {
          const color =
            typeof user.color === "string" ? user.color : "#0f766e";
          return {
            nodeName: "span",
            class: "collaboration-carets__selection",
            style: `background-color: ${color}29;`,
            "data-user": typeof user.name === "string" ? user.name : "",
          };
        },
      })
    );
  }

  return baseExtensions;
}
