"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { countWordsAndChars } from "@/features/editor/utils/editor-helpers";
import { formatExactDate, formatRelativeTime } from "@/lib/format/date";

interface EditorStatusBarProps {
  editor: Editor | null;
  updatedAt: Date | string;
  ownerName: string;
}

export function EditorStatusBar({
  editor,
  updatedAt,
  ownerName,
}: EditorStatusBarProps) {
  return (
    <footer className="border-t border-border/70 bg-background/85">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-6">
        {editor ? (
          <WordStats editor={editor} />
        ) : (
          <span>0 words · 0 characters</span>
        )}

        <Tooltip>
          <TooltipTrigger
            render={
              <span className="cursor-default text-xs text-muted-foreground" />
            }
          >
            Last edited {formatRelativeTime(updatedAt)} · Owned by {ownerName}
          </TooltipTrigger>
          <TooltipContent>{formatExactDate(updatedAt)}</TooltipContent>
        </Tooltip>
      </div>
    </footer>
  );
}

function WordStats({ editor }: { editor: Editor }) {
  const stats = useEditorState({
    editor,
    selector: ({ editor: e }) => countWordsAndChars(e.getText()),
  });

  return (
    <div className="flex items-center gap-3">
      <span>
        {stats.words} {stats.words === 1 ? "word" : "words"}
      </span>
      <span aria-hidden="true">·</span>
      <span>
        {stats.characters}{" "}
        {stats.characters === 1 ? "character" : "characters"}
      </span>
    </div>
  );
}
