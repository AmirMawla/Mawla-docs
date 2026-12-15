import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    toggleBlock: {
      setToggleBlock: (summary?: string) => ReturnType;
    };
  }
}

export const ToggleBlock = Node.create({
  name: "toggleBlock",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      summary: {
        default: "Toggle details",
        parseHTML: (element) =>
          element.getAttribute("data-summary") || "Toggle details",
        renderHTML: (attributes) => ({
          "data-summary":
            typeof attributes.summary === "string" && attributes.summary.trim()
              ? attributes.summary
              : "Toggle details",
        }),
      },
      open: {
        default: true,
        parseHTML: (element) => element.getAttribute("data-open") !== "false",
        renderHTML: (attributes) => ({
          "data-open": attributes.open === false ? "false" : "true",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-toggle]" }, { tag: "details[data-toggle]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-toggle": "true",
        class: "mawlio-toggle-block",
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setToggleBlock:
        (summary = "Toggle section") =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { summary, open: true },
            content: [{ type: "paragraph" }],
          });
        },
    };
  },
});

