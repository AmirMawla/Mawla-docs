import { Extension, Mark, mergeAttributes } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";

export type EditorMode = "editing" | "suggesting" | "viewing";
export type SuggestionType = "ins" | "del";

export interface SuggestionItem {
  id: string;
  type: SuggestionType;
  authorId: string;
  authorName: string;
  text: string;
}

export interface SuggestingStorage {
  mode: EditorMode;
  authorId: string;
  authorName: string;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    suggesting: {
      setEditorMode: (mode: EditorMode) => ReturnType;
      setSuggestingUser: (user: { id: string; name: string }) => ReturnType;
      acceptSuggestion: (suggestionId: string) => ReturnType;
      rejectSuggestion: (suggestionId: string) => ReturnType;
      acceptAllSuggestions: () => ReturnType;
      rejectAllSuggestions: () => ReturnType;
    };
  }
}

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;
const SUGGESTING_PLUGIN_KEY = new PluginKey("mawlioSuggestingMode");

function createSuggestionId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `sug_${Date.now().toString(36)}_${rand}`;
}

export const SuggestionMark = Mark.create({
  name: "suggestion",

  inclusive: false,
  spanning: true,
  excludes: "",

  addAttributes() {
    return {
      suggestionId: {
        default: null,
        parseHTML: (el) => {
          const val = el.getAttribute("data-suggestion-id")?.trim();
          return val && SAFE_ID_PATTERN.test(val) ? val : null;
        },
        renderHTML: (attrs) => {
          const id =
            typeof attrs.suggestionId === "string"
              ? attrs.suggestionId.trim()
              : "";
          return id && SAFE_ID_PATTERN.test(id)
            ? { "data-suggestion-id": id }
            : {};
        },
      },
      type: {
        default: "ins",
        parseHTML: (el) =>
          el.getAttribute("data-suggestion-type") === "del" ? "del" : "ins",
        renderHTML: (attrs) => ({
          "data-suggestion-type": attrs.type === "del" ? "del" : "ins",
        }),
      },
      authorId: {
        default: "user",
        parseHTML: (el) => el.getAttribute("data-suggestion-author-id") || "user",
        renderHTML: (attrs) => ({
          "data-suggestion-author-id": String(attrs.authorId ?? "user").slice(0, 64),
        }),
      },
      authorName: {
        default: "Collaborator",
        parseHTML: (el) =>
          el.getAttribute("data-suggestion-author") || "Collaborator",
        renderHTML: (attrs) => ({
          "data-suggestion-author": String(
            attrs.authorName ?? "Collaborator"
          ).slice(0, 80),
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[data-suggestion-id]",
        getAttrs: (el) => {
          if (typeof el === "string") return false;
          const id = el.getAttribute("data-suggestion-id")?.trim();
          return id && SAFE_ID_PATTERN.test(id) ? {} : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const kind =
      HTMLAttributes["data-suggestion-type"] === "del" ? "del" : "ins";
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        class: `mawlio-suggestion mawlio-suggestion--${kind}`,
        title: `${kind === "ins" ? "Suggested addition" : "Suggested deletion"} by ${
          HTMLAttributes["data-suggestion-author"] ?? "Collaborator"
        }`,
      }),
      0,
    ];
  },
});

export function collectSuggestions(doc: ProseMirrorNode): SuggestionItem[] {
  const map = new Map<string, SuggestionItem>();

  doc.descendants((node) => {
    if (!node.isText || !node.text) return;
    for (const mark of node.marks) {
      if (mark.type.name !== "suggestion") continue;
      const id = String(mark.attrs.suggestionId ?? "");
      if (!id) continue;
      const existing = map.get(id);
      if (existing) {
        existing.text += node.text;
      } else {
        map.set(id, {
          id,
          type: mark.attrs.type === "del" ? "del" : "ins",
          authorId: String(mark.attrs.authorId ?? "user"),
          authorName: String(mark.attrs.authorName ?? "Collaborator"),
          text: node.text,
        });
      }
    }
  });

  return Array.from(map.values());
}

function findAdjacentInsMarkId(
  doc: ProseMirrorNode,
  pos: number,
  authorId: string
): string | null {
  if (pos <= 1) return null;
  const resolved = doc.resolve(Math.max(1, pos - 1));
  for (const mark of resolved.marks()) {
    if (
      mark.type.name === "suggestion" &&
      mark.attrs.type === "ins" &&
      mark.attrs.authorId === authorId &&
      typeof mark.attrs.suggestionId === "string"
    ) {
      return mark.attrs.suggestionId;
    }
  }
  return null;
}

export const SuggestingExtension = Extension.create<
  Record<string, never>,
  SuggestingStorage
>({
  name: "suggesting",

  addStorage() {
    return {
      mode: "editing",
      authorId: "user",
      authorName: "Collaborator",
    };
  },

  addExtensions() {
    return [SuggestionMark];
  },

  addCommands() {
    const resolveSuggestions = (
      mode: "accept" | "reject",
      targetId?: string
    ) => {
      return ({
        tr,
        state,
        dispatch,
      }: {
        tr: import("@tiptap/pm/state").Transaction;
        state: import("@tiptap/pm/state").EditorState;
        dispatch?: (tr: import("@tiptap/pm/state").Transaction) => void;
      }) => {
        const markType = state.schema.marks.suggestion;
        if (!markType) return false;

        const rangesToDelete: Array<{ from: number; to: number }> = [];
        const rangesToUnmark: Array<{
          from: number;
          to: number;
          mark: import("@tiptap/pm/model").Mark;
        }> = [];

        state.doc.descendants((node, pos) => {
          if (!node.isText) return;
          for (const mark of node.marks) {
            if (mark.type !== markType) continue;
            if (targetId && mark.attrs.suggestionId !== targetId) continue;

            const isIns = mark.attrs.type !== "del";
            const shouldDeleteText =
              (mode === "accept" && !isIns) || (mode === "reject" && isIns);

            if (shouldDeleteText) {
              rangesToDelete.push({ from: pos, to: pos + node.nodeSize });
            } else {
              rangesToUnmark.push({ from: pos, to: pos + node.nodeSize, mark });
            }
          }
        });

        if (rangesToDelete.length === 0 && rangesToUnmark.length === 0) {
          return false;
        }

        for (const item of rangesToUnmark) {
          tr.removeMark(item.from, item.to, item.mark);
        }

        // Delete ranges in reverse document order to keep positions valid
        rangesToDelete
          .sort((a, b) => b.from - a.from)
          .forEach(({ from, to }) => {
            tr.delete(from, to);
          });

        dispatch?.(tr);
        return true;
      };
    };

    return {
      setEditorMode:
        (mode: EditorMode) =>
        ({ editor }) => {
          this.storage.mode = mode;
          editor.setEditable(mode !== "viewing");
          return true;
        },
      setSuggestingUser:
        (user) =>
        () => {
          this.storage.authorId = user.id;
          this.storage.authorName = user.name;
          return true;
        },
      acceptSuggestion: (suggestionId) => resolveSuggestions("accept", suggestionId),
      rejectSuggestion: (suggestionId) => resolveSuggestions("reject", suggestionId),
      acceptAllSuggestions: () => resolveSuggestions("accept"),
      rejectAllSuggestions: () => resolveSuggestions("reject"),
    };
  },

  addProseMirrorPlugins() {
    const storage = this.storage;

    return [
      new Plugin({
        key: SUGGESTING_PLUGIN_KEY,
        props: {
          handleTextInput: (view, from, to, text) => {
            if (storage.mode !== "suggesting") return false;
            const markType = view.state.schema.marks.suggestion;
            if (!markType) return false;

            const tr = view.state.tr;
            const insertPos = to;

            if (to > from) {
              const delMark = markType.create({
                suggestionId: createSuggestionId(),
                type: "del",
                authorId: storage.authorId,
                authorName: storage.authorName,
              });
              tr.addMark(from, to, delMark);
            }

            const existingInsId = findAdjacentInsMarkId(
              view.state.doc,
              from,
              storage.authorId
            );
            const insMark = markType.create({
              suggestionId: existingInsId ?? createSuggestionId(),
              type: "ins",
              authorId: storage.authorId,
              authorName: storage.authorName,
            });

            tr.insertText(text, insertPos);
            tr.addMark(insertPos, insertPos + text.length, insMark);
            tr.setSelection(
              TextSelection.create(tr.doc, insertPos + text.length)
            );
            view.dispatch(tr);
            return true;
          },

          handleKeyDown: (view, event) => {
            if (storage.mode !== "suggesting") return false;
            if (event.key !== "Backspace" && event.key !== "Delete") {
              return false;
            }
            const markType = view.state.schema.marks.suggestion;
            if (!markType) return false;

            const { from, to, empty } = view.state.selection;
            let delFrom = from;
            let delTo = to;

            if (empty) {
              if (event.key === "Backspace") {
                if (from <= 1) return true;
                delFrom = from - 1;
                delTo = from;
              } else {
                if (from >= view.state.doc.content.size - 1) return true;
                delFrom = from;
                delTo = from + 1;
              }
            }

            // Verify whether entire range is already own pending insertion -> delete cleanly
            let onlyOwnInsertion = delTo > delFrom;
            view.state.doc.nodesBetween(delFrom, delTo, (node) => {
              if (!node.isText) return;
              const ownIns = node.marks.some(
                (m) =>
                  m.type === markType &&
                  m.attrs.type === "ins" &&
                  m.attrs.authorId === storage.authorId
              );
              if (!ownIns) onlyOwnInsertion = false;
            });

            const tr = view.state.tr;
            if (onlyOwnInsertion) {
              tr.delete(delFrom, delTo);
              tr.setSelection(TextSelection.create(tr.doc, delFrom));
            } else {
              const delMark = markType.create({
                suggestionId: createSuggestionId(),
                type: "del",
                authorId: storage.authorId,
                authorName: storage.authorName,
              });
              tr.addMark(delFrom, delTo, delMark);
              const nextCaret = event.key === "Backspace" ? delFrom : delTo;
              tr.setSelection(TextSelection.create(tr.doc, nextCaret));
            }
            view.dispatch(tr);
            return true;
          },
        },
      }),
    ];
  },
});
