import { Node, mergeAttributes } from "@tiptap/core";

export type CalloutVariant = "info" | "tip" | "warning" | "danger";

const ALLOWED_VARIANTS = new Set<CalloutVariant>([
  "info",
  "tip",
  "warning",
  "danger",
]);

function normalizeVariant(raw: unknown): CalloutVariant {
  if (typeof raw === "string") {
    const lower = raw.trim().toLowerCase() as CalloutVariant;
    if (ALLOWED_VARIANTS.has(lower)) return lower;
  }
  return "info";
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    callout: {
      setCallout: (variant?: CalloutVariant) => ReturnType;
      toggleCallout: (variant?: CalloutVariant) => ReturnType;
    };
  }
}

export const CalloutNode = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      variant: {
        default: "info" as CalloutVariant,
        parseHTML: (element) =>
          normalizeVariant(element.getAttribute("data-callout")),
        renderHTML: (attributes) => {
          const variant = normalizeVariant(attributes.variant);
          return {
            "data-callout": variant,
            class: `mawlio-callout mawlio-callout--${variant}`,
          };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "aside[data-callout]" }, { tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["aside", mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setCallout:
        (variant = "info") =>
        ({ commands }) => {
          return commands.wrapIn(this.name, {
            variant: normalizeVariant(variant),
          });
        },
      toggleCallout:
        (variant = "info") =>
        ({ commands }) => {
          return commands.toggleWrap(this.name, {
            variant: normalizeVariant(variant),
          });
        },
    };
  },
});

