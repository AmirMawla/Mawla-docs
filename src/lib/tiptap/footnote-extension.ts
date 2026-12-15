import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    footnote: {
      insertFootnote: (note: string) => ReturnType;
    };
  }
}

export const FootnoteNode = Node.create({
  name: "footnote",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: "fn-1",
        parseHTML: (el) => el.getAttribute("data-footnote-id") || "fn-1",
        renderHTML: (attrs) => ({
          "data-footnote-id":
            typeof attrs.id === "string" ? attrs.id : "fn-1",
        }),
      },
      number: {
        default: 1,
        parseHTML: (el) => {
          const parsed = Number.parseInt(
            el.getAttribute("data-footnote-number") || "1",
            10
          );
          return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
        },
        renderHTML: (attrs) => ({
          "data-footnote-number": String(attrs.number ?? 1),
        }),
      },
      note: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-footnote-note") || "",
        renderHTML: (attrs) => {
          const text = typeof attrs.note === "string" ? attrs.note : "";
          return {
            "data-footnote-note": text,
            title: text,
          };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "sup[data-footnote-id]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const num = HTMLAttributes["data-footnote-number"] ?? "1";
    return [
      "sup",
      mergeAttributes(HTMLAttributes, {
        class: "mawlio-footnote-ref",
      }),
      `[${num}]`,
    ];
  },

  addCommands() {
    return {
      insertFootnote:
        (note) =>
        ({ state, commands }) => {
          let maxNumber = 0;
          state.doc.descendants((node) => {
            if (node.type.name === this.name) {
              const n = Number(node.attrs.number ?? 0);
              if (n > maxNumber) maxNumber = n;
            }
          });
          const nextNum = maxNumber + 1;
          return commands.insertContent({
            type: this.name,
            attrs: {
              id: `fn-${nextNum}-${Math.random().toString(36).slice(2, 6)}`,
              number: nextNum,
              note: note.trim(),
            },
          });
        },
    };
  },
});

