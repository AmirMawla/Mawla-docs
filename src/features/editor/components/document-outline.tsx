"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { Bookmark, ListTree, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isDesktop;
}

function resolveDomElement(editor: Editor, pos: number): HTMLElement | null {
  try {
    const clampedPos = Math.min(pos, editor.state.doc.content.size);
    const domInfo = editor.view.domAtPos(clampedPos);
    const node = domInfo.node;
    const baseEl =
      node instanceof HTMLElement ? node : node.parentElement;
    return baseEl?.closest("h1, h2, h3, a[data-bookmark-id], span[data-bookmark-id]") as HTMLElement | null ?? baseEl;
  } catch {
    return null;
  }
}

export function DocumentOutline({
  editor,
  open,
  scrollContainerRef,
  onClose,
}: DocumentOutlineProps) {
  const isDesktop = useIsDesktop();
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const rawEntries = useEditorState({
    editor,
    selector: ({ editor: e }) => (e ? extractDocumentOutline(e) : []),
  });
  const entries = useMemo(() => rawEntries ?? [], [rawEntries]);

  // Track active heading/bookmark as the user scrolls or moves the caret
  useEffect(() => {
    if (!open || !editor || entries.length === 0) {
      setActiveKey(null);
      return;
    }

    const computeActive = () => {
      const container = scrollContainerRef?.current;
      const containerTop = container
        ? container.getBoundingClientRect().top
        : 120;
      const activationLine = containerTop + 96;

      let candidate: OutlineEntry | null = null;
      for (const entry of entries) {
        const el = resolveDomElement(editor, entry.pos);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= activationLine) {
          candidate = entry;
        } else {
          break;
        }
      }

      if (!candidate && entries.length > 0) {
        candidate = entries[0];
      }

      if (container) {
        const nearBottom =
          container.scrollTop + container.clientHeight >=
          container.scrollHeight - 24;
        if (nearBottom && entries.length > 0) {
          candidate = entries[entries.length - 1];
        }
      }

      setActiveKey((prev) =>
        candidate && prev !== candidate.key ? candidate.key : prev ?? candidate?.key ?? null
      );
    };

    computeActive();

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(computeActive);
    };

    const container = scrollContainerRef?.current;
    container?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    editor.on("selectionUpdate", computeActive);
    editor.on("update", onScroll);

    return () => {
      container?.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      editor.off("selectionUpdate", computeActive);
      editor.off("update", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [editor, entries, open, scrollContainerRef]);

  // Keep the highlighted outline entry visible within the outline scroll list
  useEffect(() => {
    if (!activeKey) return;
    const btn = itemRefs.current.get(activeKey);
    btn?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeKey]);

  if (!open || !editor) {
    return null;
  }

  function jumpToEntry(entry: OutlineEntry) {
    if (!editor) return;
    setActiveKey(entry.key);
    editor.chain().focus().setTextSelection(entry.pos).run();
    const targetEl = resolveDomElement(editor, entry.pos);
    targetEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!isDesktop) {
      onClose();
    }
  }

  const listBody = (
    <ScrollArea className="min-h-0 flex-1 p-3">
      {entries.length === 0 ? (
        <p className="px-2 py-4 text-xs text-muted-foreground">
          Add headings (H1–H3) or bookmarks to build an automatic outline.
        </p>
      ) : (
        <nav aria-label="Headings and bookmarks" className="space-y-0.5">
          {entries.map((entry) => {
            const isActive = entry.key === activeKey;
            return (
              <button
                key={entry.key}
                ref={(el) => {
                  if (el) itemRefs.current.set(entry.key, el);
                  else itemRefs.current.delete(entry.key);
                }}
                type="button"
                aria-current={isActive ? "location" : undefined}
                onClick={() => jumpToEntry(entry)}
                className={cn(
                  "relative flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-foreground",
                  entry.kind === "bookmark"
                    ? "text-primary"
                    : entry.level === 1
                      ? "font-semibold text-foreground"
                      : entry.level === 2
                        ? "pl-5 text-muted-foreground"
                        : "pl-8 text-muted-foreground/90",
                  isActive &&
                    "bg-accent/90 font-semibold text-foreground before:absolute before:top-1.5 before:bottom-1.5 before:left-0.5 before:w-0.5 before:rounded-full before:bg-primary"
                )}
              >
                {entry.kind === "bookmark" && (
                  <Bookmark className="size-3 shrink-0" />
                )}
                <span className="truncate">{entry.text}</span>
              </button>
            );
          })}
        </nav>
      )}
    </ScrollArea>
  );

  if (isDesktop) {
    return (
      <aside
        aria-label="Document outline"
        className="no-print flex h-full min-h-0 w-64 shrink-0 flex-col border-r border-border/75 bg-background/90 backdrop-blur-md"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border/70 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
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
        {listBody}
      </aside>
    );
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent side="left" className="flex h-full w-72 flex-col gap-0 p-0">
        <SheetHeader className="shrink-0 border-b border-border/70 px-4 py-3 pr-11">
          <SheetTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <ListTree className="size-3.5 text-primary" />
            Outline
          </SheetTitle>
          <SheetDescription className="sr-only">
            Document headings and bookmarks navigation
          </SheetDescription>
        </SheetHeader>
        {listBody}
      </SheetContent>
    </Sheet>
  );
}
