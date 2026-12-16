"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Bookmark, Link2, Superscript as SuperscriptIcon, Table2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { slugifyBookmarkId } from "@/lib/tiptap/bookmark-extension";
import { cn } from "@/lib/utils";

interface BookmarkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (label: string) => void;
}

export function BookmarkDialog({
  open,
  onOpenChange,
  onInsert,
}: BookmarkDialogProps) {
  const [label, setLabel] = useState("Key Section");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLabel("Key Section");
      setError(null);
    }
  }, [open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError("Please enter a bookmark name.");
      return;
    }
    onInsert(trimmed);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bookmark className="size-4 text-primary" />
            Insert bookmark anchor
          </DialogTitle>
          <DialogDescription>
            Create an anchor in this document so you can jump to it from the Outline or link to it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="bookmark-name-input"
              className="text-xs font-medium text-foreground"
            >
              Bookmark name
            </label>
            <Input
              id="bookmark-name-input"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Architecture Decision"
              maxLength={80}
              autoFocus
            />
            {label.trim() && (
              <p className="font-mono text-[11px] text-muted-foreground">
                Anchor link: #{slugifyBookmarkId(label).replace(/-[a-z0-9]{4}$/, "-...")}
              </p>
            )}
            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Insert bookmark</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface FootnoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (note: string) => void;
}

export function FootnoteDialog({
  open,
  onOpenChange,
  onInsert,
}: FootnoteDialogProps) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNote("");
      setError(null);
    }
  }, [open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setError("Please enter footnote text.");
      return;
    }
    onInsert(trimmed);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SuperscriptIcon className="size-4 text-primary" />
            Insert footnote
          </DialogTitle>
          <DialogDescription>
            Add a numbered reference note at the current cursor position.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="footnote-note-input"
              className="text-xs font-medium text-foreground"
            >
              Footnote citation or note
            </label>
            <Textarea
              id="footnote-note-input"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Citation, source URL, or clarifying side note..."
              rows={3}
              autoFocus
            />
            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Insert footnote</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface LinkDialogProps {
  editor: Editor;
  open: boolean;
  initialUrl: string;
  hasExistingLink: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (url: string) => void;
  onRemove: () => void;
}

export function LinkDialog({
  editor,
  open,
  initialUrl,
  hasExistingLink,
  onOpenChange,
  onApply,
  onRemove,
}: LinkDialogProps) {
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<Array<{ id: string; label: string }>>([]);

  useEffect(() => {
    if (!open) return;
    setUrl(initialUrl);
    setError(null);
    const found: Array<{ id: string; label: string }> = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === "bookmark" && typeof node.attrs.id === "string") {
        found.push({
          id: node.attrs.id,
          label:
            typeof node.attrs.label === "string" && node.attrs.label.trim()
              ? node.attrs.label.trim()
              : node.attrs.id,
        });
      }
    });
    setBookmarks(found);
  }, [editor, initialUrl, open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      onRemove();
      onOpenChange(false);
      return;
    }
    if (!/^(https?:\/\/|mailto:|#)/i.test(trimmed)) {
      setError("Enter a valid https://, http://, mailto:, or #bookmark URL.");
      return;
    }
    onApply(trimmed);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="size-4 text-primary" />
            {hasExistingLink ? "Edit link" : "Insert link"}
          </DialogTitle>
          <DialogDescription>
            Link to an external website, email address, or a bookmark in this document.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="link-url-input"
              className="text-xs font-medium text-foreground"
            >
              Destination URL
            </label>
            <Input
              id="link-url-input"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://example.com or #bm-section"
              autoFocus
            />
            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}
          </div>

          {bookmarks.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Document bookmarks
              </p>
              <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                {bookmarks.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => {
                      setUrl(`#${bm.id}`);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
                  >
                    <Bookmark className="size-3 text-primary" />
                    {bm.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <DialogFooter className="sm:justify-between">
            {hasExistingLink ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  onRemove();
                  onOpenChange(false);
                }}
                className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Unlink className="size-3.5" />
                Remove link
              </Button>
            ) : (
              <span />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Apply link</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface TableInsertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (options: {
    rows: number;
    cols: number;
    withHeaderRow: boolean;
  }) => void;
}

const GRID_MAX_ROWS = 8;
const GRID_MAX_COLS = 10;

export function TableInsertDialog({
  open,
  onOpenChange,
  onInsert,
}: TableInsertDialogProps) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [hoverSize, setHoverSize] = useState<{ r: number; c: number } | null>(null);
  const [withHeaderRow, setWithHeaderRow] = useState(true);

  useEffect(() => {
    if (open) {
      setRows(3);
      setCols(3);
      setHoverSize(null);
      setWithHeaderRow(true);
    }
  }, [open]);

  const activeRows = hoverSize?.r ?? rows;
  const activeCols = hoverSize?.c ?? cols;

  function commit(r: number, c: number) {
    const clampedRows = Math.max(1, Math.min(25, r));
    const clampedCols = Math.max(1, Math.min(12, c));
    onInsert({
      rows: clampedRows,
      cols: clampedCols,
      withHeaderRow,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Table2 className="size-4 text-primary" />
            Insert table
          </DialogTitle>
          <DialogDescription>
            Hover the grid to pick dimensions or enter a custom number of rows and columns.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-lg border border-border/80 bg-muted/20 p-3">
            <div
              className="grid grid-cols-10 gap-1"
              onMouseLeave={() => setHoverSize(null)}
            >
              {Array.from({ length: GRID_MAX_ROWS * GRID_MAX_COLS }, (_, idx) => {
                const r = Math.floor(idx / GRID_MAX_COLS) + 1;
                const c = (idx % GRID_MAX_COLS) + 1;
                const highlighted = r <= activeRows && c <= activeCols;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    aria-label={`${r} rows by ${c} columns`}
                    onMouseEnter={() => setHoverSize({ r, c })}
                    onClick={() => commit(r, c)}
                    className={cn(
                      "size-5 rounded-[3px] border transition-colors",
                      highlighted
                        ? "border-primary bg-primary/25"
                        : "border-border bg-background hover:border-primary/50"
                    )}
                  />
                );
              })}
            </div>
            <span className="mt-2 font-mono text-xs font-medium text-foreground">
              {activeRows} rows × {activeCols} columns
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="table-rows-input"
                className="text-xs font-medium text-foreground"
              >
                Rows (1–25)
              </label>
              <Input
                id="table-rows-input"
                type="number"
                min={1}
                max={25}
                value={rows}
                onChange={(e) =>
                  setRows(Math.max(1, Math.min(25, Number(e.target.value) || 1)))
                }
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="table-cols-input"
                className="text-xs font-medium text-foreground"
              >
                Columns (1–12)
              </label>
              <Input
                id="table-cols-input"
                type="number"
                min={1}
                max={12}
                value={cols}
                onChange={(e) =>
                  setCols(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                }
                className="h-8 text-xs"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
            <input
              type="checkbox"
              checked={withHeaderRow}
              onChange={(e) => setWithHeaderRow(e.target.checked)}
              className="size-3.5 accent-primary"
            />
            Include header row
          </label>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" onClick={() => commit(rows, cols)}>
            Insert {rows} × {cols} table
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
