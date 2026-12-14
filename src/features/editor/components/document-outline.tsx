"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { Bookmark, ListTree, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export interface OutlineEntry {
  key: string;
  kind: "heading" | "bookmark";
  level: number;
  text: string;
  pos: number;
}

export function extractDocumentOutline(editor: Editor): OutlineEntry[] {
  const entries: OutlineEntry[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading") {
      const text = node.textContent.trim();
      if (text) {
        entries.push({
          key: `h-${pos}`,
          kind: "heading",
          level: Number(node.attrs.level ?? 1),
          text,
          pos: pos + 1,
        });
      }
      return;
    }

    if (node.type.name === "bookmark") {
      const label =
        typeof node.attrs.label === "string" && node.attrs.label.trim()
          ? node.attrs.label.trim()
          : "Bookmark";
      entries.push({
        key: `bm-${pos}`,
        kind: "bookmark",
        level: 2,
        text: label,
        pos,
      });
    }
  });
  return entries;
}

interface DocumentOutlineProps {
  editor: Editor | null;
  open: boolean;
  onClose: () => void;
}

export function DocumentOutline({
  editor,
  open,
  onClose,
}: DocumentOutlineProps) {
  const rawEntries = useEditorState({
    editor,
    selector: ({ editor: e }) => (e ? extractDocumentOutline(e) : []),
  });
  const entries = rawEntries ?? [];

  if (!open || !editor) {
    return null;
  }

  function jumpToEntry(entry: OutlineEntry) {
    if (!editor) return;
    editor.chain().focus().setTextSelection(entry.pos).run();
    try {
      const domInfo = editor.view.domAtPos(entry.pos);
      const targetEl =
        domInfo.node instanceof HTMLElement
          ? domInfo.node
          : domInfo.node.parentElement;
      targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      // Ignore DOM scroll lookup error if position shifted
    }
  }

  return (
    <aside
      aria-label="Document outline"
      className="no-print hidden w-64 shrink-0 border-r border-border/75 bg-background/90 backdrop-blur-md lg:flex lg:flex-col"
    >
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <ListTree className="size-3.5 text-primary" />
          Outline
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Close outline"
          onClick={onClose}
        >
          <X className="size-3.5" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-3">
        {entries.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            Add headings (H1–H3) or bookmarks to build an automatic outline.
          </p>
        ) : (
          <nav aria-label="Headings and bookmarks" className="space-y-0.5">
            {entries.map((entry) => (
              <button
                key={entry.key}
                type="button"
                onClick={() => jumpToEntry(entry)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-foreground",
                  entry.kind === "bookmark"
                    ? "text-primary"
                    : entry.level === 1
                      ? "font-semibold text-foreground"
                      : entry.level === 2
                        ? "pl-5 text-muted-foreground"
                        : "pl-8 text-muted-foreground/90"
                )}
              >
                {entry.kind === "bookmark" && (
                  <Bookmark className="size-3 shrink-0" />
                )}
                <span className="truncate">{entry.text}</span>
              </button>
            ))}
          </nav>
        )}
      </ScrollArea>
    </aside>
  );
}
