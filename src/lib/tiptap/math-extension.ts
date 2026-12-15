import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    mathBlock: {
      insertMathBlock: (latex?: string) => ReturnType;
    };
    mathInline: {
      insertMathInline: (latex?: string) => ReturnType;
    };
  }
}

export const MathBlock = Node.create({
  name: "mathBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      latex: {
        default: "\\sum_{i=1}^{n} x_i = \\frac{n(n+1)}{2}",
        parseHTML: (element) =>
          element.getAttribute("data-latex") || "E = mc^2",
        renderHTML: (attributes) => ({
          "data-latex":
            typeof attributes.latex === "string" ? attributes.latex : "E = mc^2",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-math-block]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const latex =
      typeof HTMLAttributes["data-latex"] === "string"
        ? HTMLAttributes["data-latex"]
        : "E = mc^2";
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-math-block": "true",
        class: "mawlio-math-block",
      }),
      latex,
    ];
  },

  addCommands() {
    return {
      insertMathBlock:
        (latex = "\\int_{a}^{b} f(x)\\,dx = F(b) - F(a)") =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { latex },
          });
        },
    };
  },
});

export const MathInline = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: "E = mc^2",
        parseHTML: (element) =>
          element.getAttribute("data-latex") || "E = mc^2",
        renderHTML: (attributes) => ({
          "data-latex":
            typeof attributes.latex === "string" ? attributes.latex : "E = mc^2",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-math-inline]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const latex =
      typeof HTMLAttributes["data-latex"] === "string"
        ? HTMLAttributes["data-latex"]
        : "E = mc^2";
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-math-inline": "true",
        class: "mawlio-math-inline",
      }),
      latex,
    ];
  },

  addCommands() {
    return {
      insertMathInline:
        (latex = "a^2 + b^2 = c^2") =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { latex },
          });
        },
    };
  },
});

