import { Extension } from "@tiptap/core";
import type { Node as PmNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export interface SearchMatchRange {
  from: number;
  to: number;
}

export interface SearchReplaceStorage {
  searchTerm: string;
  replaceTerm: string;
  caseSensitive: boolean;
  useRegex: boolean;
  results: SearchMatchRange[];
  currentIndex: number;
  regexError: string | null;
}

export const searchReplacePluginKey = new PluginKey<DecorationSet>(
  "mawlioSearchReplace"
);

export function findMatchesInDoc(
  doc: PmNode,
  searchTerm: string,
  options: { caseSensitive: boolean; useRegex: boolean }
): { results: SearchMatchRange[]; regexError: string | null } {
  if (!searchTerm) {
    return { results: [], regexError: null };
  }

  let pattern: RegExp;
  try {
    const flags = options.caseSensitive ? "g" : "gi";
    const source = options.useRegex
      ? searchTerm
      : searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    pattern = new RegExp(source, flags);
  } catch (err) {
    return {
      results: [],
      regexError: err instanceof Error ? err.message : "Invalid regular expression",
    };
  }

  const results: SearchMatchRange[] = [];

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;

    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(node.text)) !== null) {
      if (match[0].length === 0) {
        pattern.lastIndex += 1;
        continue;
      }
      results.push({
        from: pos + match.index,
        to: pos + match.index + match[0].length,
      });
      if (results.length >= 500) {
        return false;
      }
    }
  });

  return { results, regexError: null };
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    searchReplace: {
      setSearchQuery: (query: {
        searchTerm?: string;
        replaceTerm?: string;
        caseSensitive?: boolean;
        useRegex?: boolean;
      }) => ReturnType;
      nextSearchResult: () => ReturnType;
      prevSearchResult: () => ReturnType;
      replaceCurrentSearchResult: () => ReturnType;
      replaceAllSearchResults: () => ReturnType;
      clearSearchResults: () => ReturnType;
    };
  }
}

export const SearchReplaceExtension = Extension.create<
  Record<string, never>,
  SearchReplaceStorage
>({
  name: "searchReplace",

  addStorage() {
    return {
      searchTerm: "",
      replaceTerm: "",
      caseSensitive: false,
      useRegex: false,
      results: [],
      currentIndex: -1,
      regexError: null,
    };
  },

  addCommands() {
    const recomputeAndDispatch = (tr: Transaction, doc: PmNode) => {
      const { results, regexError } = findMatchesInDoc(
        doc,
        this.storage.searchTerm,
        {
          caseSensitive: this.storage.caseSensitive,
          useRegex: this.storage.useRegex,
        }
      );
      this.storage.results = results;
      this.storage.regexError = regexError;
      if (results.length === 0) {
        this.storage.currentIndex = -1;
      } else if (
        this.storage.currentIndex < 0 ||
        this.storage.currentIndex >= results.length
      ) {
        this.storage.currentIndex = 0;
      }
      tr.setMeta(searchReplacePluginKey, { refreshed: true });
    };

    return {
      setSearchQuery:
        (query) =>
        ({ state, tr, dispatch }) => {
          if (query.searchTerm !== undefined) {
            this.storage.searchTerm = query.searchTerm;
          }
          if (query.replaceTerm !== undefined) {
            this.storage.replaceTerm = query.replaceTerm;
          }
          if (query.caseSensitive !== undefined) {
            this.storage.caseSensitive = query.caseSensitive;
          }
          if (query.useRegex !== undefined) {
            this.storage.useRegex = query.useRegex;
          }
          recomputeAndDispatch(tr, state.doc);
          if (dispatch) dispatch(tr);
          return true;
        },

      nextSearchResult:
        () =>
        ({ tr, dispatch }) => {
          const total = this.storage.results.length;
          if (total === 0) return false;
          this.storage.currentIndex = (this.storage.currentIndex + 1) % total;
          tr.setMeta(searchReplacePluginKey, { refreshed: true });
          if (dispatch) dispatch(tr);
          return true;
        },

      prevSearchResult:
        () =>
        ({ tr, dispatch }) => {
          const total = this.storage.results.length;
          if (total === 0) return false;
          this.storage.currentIndex =
            (this.storage.currentIndex - 1 + total) % total;
          tr.setMeta(searchReplacePluginKey, { refreshed: true });
          if (dispatch) dispatch(tr);
          return true;
        },

      replaceCurrentSearchResult:
        () =>
        ({ tr, dispatch }) => {
          const idx = this.storage.currentIndex;
          const match = this.storage.results[idx];
          if (!match) return false;
          tr.insertText(this.storage.replaceTerm, match.from, match.to);
          recomputeAndDispatch(tr, tr.doc);
          if (dispatch) dispatch(tr);
          return true;
        },

      replaceAllSearchResults:
        () =>
        ({ tr, dispatch }) => {
          const matches = [...this.storage.results];
          if (matches.length === 0) return false;
          for (let i = matches.length - 1; i >= 0; i -= 1) {
            const m = matches[i]!;
            tr.insertText(this.storage.replaceTerm, m.from, m.to);
          }
          recomputeAndDispatch(tr, tr.doc);
          if (dispatch) dispatch(tr);
          return true;
        },

      clearSearchResults:
        () =>
        ({ tr, dispatch }) => {
          this.storage.searchTerm = "";
          this.storage.results = [];
          this.storage.currentIndex = -1;
          this.storage.regexError = null;
          tr.setMeta(searchReplacePluginKey, { refreshed: true });
          if (dispatch) dispatch(tr);
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const storage = this.storage;

    return [
      new Plugin<DecorationSet>({
        key: searchReplacePluginKey,
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, old) => {
            if (!storage.searchTerm) {
              return DecorationSet.empty;
            }
            if (tr.docChanged) {
              const { results, regexError } = findMatchesInDoc(
                tr.doc,
                storage.searchTerm,
                {
                  caseSensitive: storage.caseSensitive,
                  useRegex: storage.useRegex,
                }
              );
              storage.results = results;
              storage.regexError = regexError;
              if (results.length === 0) {
                storage.currentIndex = -1;
              } else if (storage.currentIndex >= results.length) {
                storage.currentIndex = results.length - 1;
              }
            } else if (!tr.getMeta(searchReplacePluginKey)) {
              return old;
            }

            const decorations = storage.results.map((range, idx) =>
              Decoration.inline(range.from, range.to, {
                class:
                  idx === storage.currentIndex
                    ? "mawlio-search-match mawlio-search-match--active"
                    : "mawlio-search-match",
              })
            );
            return DecorationSet.create(tr.doc, decorations);
          },
        },
        props: {
          decorations: (state) => searchReplacePluginKey.getState(state),
        },
      }),
    ];
  },
});
