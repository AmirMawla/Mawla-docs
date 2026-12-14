import Image from "@tiptap/extension-image";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import type { AnyExtension } from "@tiptap/core";
import type * as Y from "yjs";
import type * as awarenessProtocol from "y-protocols/awareness";
import { PaginationExtension } from "@/lib/tiptap/pagination-extension";

export type DocumentImageAlign = "left" | "center" | "right";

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
  placeholderOrOptions: string | CreateEditorExtensionsOptions = "Start writing..."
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

  const collab = options.collaboration;

  const baseExtensions: AnyExtension[] = [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
      ...(collab ? { undoRedo: false } : {}),
    }),
    imageExtension,
    Placeholder.configure({
      placeholder,
    }),
    PaginationExtension.configure({
      enabled: true,
      onPageCountChange: options.onPageCountChange,
    }),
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
