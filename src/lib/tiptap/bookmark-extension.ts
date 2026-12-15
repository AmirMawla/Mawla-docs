import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    bookmark: {
      insertBookmark: (label: string, id?: string) => ReturnType;
    };
  }
}

export function slugifyBookmarkId(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `bm-${slug || "section"}-${Math.random().toString(36).slice(2, 6)}`;
}

export const BookmarkNode = Node.create({
  name: "bookmark",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: "bm-section",
        parseHTML: (el) =>
          el.getAttribute("data-bookmark-id") || el.getAttribute("id") || "bm-section",
        renderHTML: (attrs) => {
          const safeId =
            typeof attrs.id === "string" && /^bm-[a-z0-9-]+$/i.test(attrs.id)
              ? attrs.id
              : "bm-section";
          return {
            id: safeId,
            "data-bookmark-id": safeId,
          };
        },
      },
      label: {
        default: "Bookmark",
        parseHTML: (el) => el.getAttribute("data-bookmark-label") || "Bookmark",
        renderHTML: (attrs) => ({
          "data-bookmark-label":
            typeof attrs.label === "string" && attrs.label.trim()
              ? attrs.label.trim()
              : "Bookmark",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "a[data-bookmark-id]" }, { tag: "span[data-bookmark-id]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const label =
      typeof HTMLAttributes["data-bookmark-label"] === "string"
        ? HTMLAttributes["data-bookmark-label"]
        : "Bookmark";
    return [
      "a",
      mergeAttributes(HTMLAttributes, {
        href: `#${HTMLAttributes["data-bookmark-id"] ?? "bm-section"}`,
        class: "mawlio-bookmark-anchor",
        title: `Bookmark: ${label}`,
      }),
      `Bookmark: ${label}`,
    ];
  },

  addCommands() {
    return {
      insertBookmark:
        (label, id) =>
        ({ commands }) => {
          const cleanLabel = label.trim() || "Bookmark";
          return commands.insertContent({
            type: this.name,
            attrs: {
              id: id || slugifyBookmarkId(cleanLabel),
              label: cleanLabel,
            },
          });
        },
    };
  },
});

