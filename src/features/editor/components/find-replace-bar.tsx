"use client";

import { useEffect, useRef, useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  CaseSensitive,
  ChevronDown,
  ChevronUp,
  Regex,
  Replace,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SearchReplaceStorage } from "@/lib/tiptap/search-replace-extension";

interface FindReplaceBarProps {
  editor: Editor | null;
  open: boolean;
  canEdit: boolean;
  onClose: () => void;
}

export function FindReplaceBar({
  editor,
  open,
  canEdit,
  onClose,
}: FindReplaceBarProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [replaceTerm, setReplaceTerm] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const rawSearchState = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return { count: 0, current: 0, regexError: null as string | null };
      const storage = (
        e.storage as unknown as { searchReplace?: SearchReplaceStorage }
      ).searchReplace;
      return {
        count: storage?.results.length ?? 0,
        current: (storage?.currentIndex ?? -1) + 1,
        regexError: storage?.regexError ?? null,
      };
    },
  });
  const searchState = rawSearchState ?? {
    count: 0,
    current: 0,
    regexError: null as string | null,
  };

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (editor) {
      editor.commands.clearSearchResults();
    }
  }, [editor, open]);

  useEffect(() => {
    if (!editor || !open) return;
    editor.commands.setSearchQuery({
      searchTerm,
      replaceTerm,
      caseSensitive,
      useRegex,
    });
  }, [caseSensitive, editor, open, replaceTerm, searchTerm, useRegex]);

  if (!open || !editor) {
    return null;
  }

  function scrollCurrentIntoView() {
    if (!editor) return;
    const storage = (
      editor.storage as unknown as { searchReplace?: SearchReplaceStorage }
    ).searchReplace;
    const range = storage?.results[storage.currentIndex];
    if (!range) return;
    try {
      const dom = editor.view.domAtPos(range.from);
      const el =
        dom.node instanceof HTMLElement ? dom.node : dom.node.parentElement;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      // Ignore
    }
  }

  return (
    <div
      role="region"
      aria-label="Find and replace"
      className="no-print border-b border-border/75 bg-background/95 px-4 py-2.5 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <div className="flex min-w-[220px] flex-1 items-center gap-1.5 sm:max-w-xs">
          <Input
            ref={inputRef}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Find in document..."
            aria-label="Find text"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (e.shiftKey) editor.commands.prevSearchResult();
                else editor.commands.nextSearchResult();
                scrollCurrentIntoView();
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            className="h-8 text-xs"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Toggle case sensitive"
            title="Match case"
            onClick={() => setCaseSensitive((prev) => !prev)}
            className={cn(caseSensitive && "bg-primary/15 text-primary")}
          >
            <CaseSensitive className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Toggle regular expression"
            title="Use regular expression"
            onClick={() => setUseRegex((prev) => !prev)}
            className={cn(useRegex && "bg-primary/15 text-primary")}
          >
            <Regex className="size-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="min-w-[4.2rem] text-center tabular-nums">
            {searchState.regexError
              ? "Invalid regex"
              : searchState.count > 0
                ? `${searchState.current} / ${searchState.count}`
                : searchTerm
                  ? "0 / 0"
                  : ""}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Previous match"
            disabled={searchState.count === 0}
            onClick={() => {
              editor.commands.prevSearchResult();
              scrollCurrentIntoView();
            }}
          >
            <ChevronUp className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Next match"
            disabled={searchState.count === 0}
            onClick={() => {
              editor.commands.nextSearchResult();
              scrollCurrentIntoView();
            }}
          >
            <ChevronDown className="size-3.5" />
          </Button>
        </div>

        {canEdit && (
          <div className="flex min-w-[220px] flex-1 items-center gap-1.5 sm:max-w-sm">
            <Input
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              placeholder="Replace with..."
              aria-label="Replace text"
              className="h-8 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={searchState.count === 0}
              onClick={() => editor.commands.replaceCurrentSearchResult()}
              className="h-8 gap-1 px-2 text-xs"
            >
              <Replace className="size-3" />
              Replace
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={searchState.count === 0}
              onClick={() => editor.commands.replaceAllSearchResults()}
              className="h-8 px-2 text-xs"
            >
              All
            </Button>
          </div>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Close find and replace"
          onClick={onClose}
          className="ml-auto"
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
