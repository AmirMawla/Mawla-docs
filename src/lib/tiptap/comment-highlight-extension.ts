import { Mark, mergeAttributes } from "@tiptap/core";

export interface CommentHighlightOptions {
  HTMLAttributes: Record<string, string>;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    commentHighlight: {
      setCommentHighlight: (commentId: string) => ReturnType;
      unsetCommentHighlight: (commentId?: string) => ReturnType;
    };
  }
}

const SAFE_COMMENT_ID_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;

export const CommentHighlight = Mark.create<CommentHighlightOptions>({
  name: "commentHighlight",

  inclusive: false,
  spanning: true,
  excludes: "",

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (element) => {
          const id = element.getAttribute("data-comment-id")?.trim();
          return id && SAFE_COMMENT_ID_PATTERN.test(id) ? id : null;
        },
        renderHTML: (attributes) => {
          const commentId =
            typeof attributes.commentId === "string"
              ? attributes.commentId.trim()
              : "";
          if (!commentId || !SAFE_COMMENT_ID_PATTERN.test(commentId)) {
            return {};
          }
          return {
            "data-comment-id": commentId,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[data-comment-id]",
        getAttrs: (element) => {
          if (typeof element === "string") return false;
          const id = element.getAttribute("data-comment-id")?.trim();
          return id && SAFE_COMMENT_ID_PATTERN.test(id) ? {} : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: "mawlio-comment-highlight",
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setCommentHighlight:
        (commentId: string) =>
        ({ commands }) => {
          if (!SAFE_COMMENT_ID_PATTERN.test(commentId.trim())) {
            return false;
          }
          return commands.setMark(this.name, { commentId: commentId.trim() });
        },
      unsetCommentHighlight:
        (commentId?: string) =>
        ({ tr, state, dispatch }) => {
          const markType = state.schema.marks[this.name];
          if (!markType) return false;
          if (!commentId) {
            return Boolean(
              dispatch?.(tr.removeMark(state.selection.from, state.selection.to, markType))
            );
          }

          let removed = false;
          state.doc.descendants((node, pos) => {
            if (!node.isText) return;
            for (const mark of node.marks) {
              if (
                mark.type === markType &&
                mark.attrs.commentId === commentId
              ) {
                tr.removeMark(pos, pos + node.nodeSize, mark);
                removed = true;
              }
            }
          });
          if (removed && dispatch) {
            dispatch(tr);
          }
          return removed;
        },
    };
  },
});

