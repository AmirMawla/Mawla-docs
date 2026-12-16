"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
  DEFAULT_PAGE_SETUP,
  type DocumentPageSetup,
  PAGE_DIMENSIONS_PX,
} from "@/domain/page-setup";
import type { CollabConnectionStatus } from "@/features/collaboration";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  countWordsAndChars,
  formatReadingTime,
} from "@/features/editor/utils/editor-helpers";
import { formatExactDate, formatRelativeTime } from "@/lib/format/date";
import { cn } from "@/lib/utils";

interface EditorStatusBarProps {
  editor: Editor | null;
  updatedAt: Date | string;
  ownerName: string;
  wsStatus?: CollabConnectionStatus;
  pageCount?: number;
  pageSetup?: DocumentPageSetup;
  onOpenPageSetup?: () => void;
}

export function EditorStatusBar({
  editor,
  updatedAt,
  ownerName,
  wsStatus,
  pageCount = 1,
  pageSetup = DEFAULT_PAGE_SETUP,
  onOpenPageSetup,
}: EditorStatusBarProps) {
  const pageLabel = PAGE_DIMENSIONS_PX[pageSetup.pageSize]?.badge ?? "Letter";
  const orientationLabel =
    pageSetup.orientation === "landscape" ? "Landscape" : "Portrait";
  const statusLabel =
    wsStatus === "connected"
      ? "Live sync"
      : wsStatus === "connecting"
        ? "Connecting live…"
        : null;

  return (
    <footer className="no-print shrink-0 border-t border-border/70 bg-background/90 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          {editor ? (
            <WordStats editor={editor} />
          ) : (
            <span>0 words · 0 characters</span>
          )}
          <span
            aria-hidden="true"
            className="hidden text-border sm:inline"
          >
            |
          </span>
          <button
            type="button"
            onClick={onOpenPageSetup}
            title="Configure page size, margins, headers & footers"
            className="hidden rounded border border-border/70 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:inline"
          >
            {pageCount} {pageCount === 1 ? "page" : "pages"} · {pageLabel} ·{" "}
            {orientationLabel}
          </button>
          {statusLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  wsStatus === "connected"
                    ? "bg-emerald-500"
                    : "animate-pulse bg-amber-500"
                )}
              />
              {statusLabel}
            </span>
          )}
        </div>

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
      <span aria-hidden="true" className="hidden md:inline">
        ·
      </span>
      <span className="hidden md:inline">{formatReadingTime(stats.words)}</span>
    </div>
  );
}
