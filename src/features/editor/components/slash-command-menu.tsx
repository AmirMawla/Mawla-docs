"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  CheckSquare,
  ChevronRightSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Loader2,
  MessageSquareWarning,
  Minus,
  Sigma,
  Sparkles,
  Table2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableInsertDialog } from "@/features/editor/components/editor-dialogs";
import { aiApi, ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface SlashCommandMenuProps {
  editor: Editor | null;
  canEdit: boolean;
}

interface SlashMatch {
  from: number;
  to: number;
  query: string;
  top: number;
  left: number;
}

interface SlashItem {
  id: string;
  label: string;
  description: string;
  keywords: string;
  category: "ai" | "blocks";
  icon: typeof Sparkles;
  run: (ctx: {
    editor: Editor;
    range: { from: number; to: number };
    openAiPrompt: (mode: "draft" | "outline" | "table") => void;
    openTablePicker: (range: { from: number; to: number }) => void;
  }) => void;
}

const SLASH_ITEMS: SlashItem[] = [
  {
    id: "ai-draft",
    label: "Ask Mawlio AI to draft",
    description: "Generate structured paragraphs & checklist from a prompt",
    keywords: "ai write generate draft assistant",
    category: "ai",
    icon: Sparkles,
    run: ({ openAiPrompt }) => openAiPrompt("draft"),
  },
  {
    id: "ai-outline",
    label: "AI Structured Outline",
    description: "Build sectioned outline with key goals & milestones",
    keywords: "ai outline heading structure plan",
    category: "ai",
    icon: Sparkles,
    run: ({ openAiPrompt }) => openAiPrompt("outline"),
  },
  {
    id: "ai-table",
    label: "AI Comparison Table",
    description: "Generate a formatted data table from your topic",
    keywords: "ai table matrix comparison",
    category: "ai",
    icon: Sparkles,
    run: ({ openAiPrompt }) => openAiPrompt("table"),
  },
  {
    id: "h1",
    label: "Heading 1",
    description: "Large document section title",
    keywords: "h1 heading title",
    category: "blocks",
    icon: Heading1,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleHeading({ level: 1 }).run(),
  },
  {
    id: "h2",
    label: "Heading 2",
    description: "Medium subsection heading",
    keywords: "h2 heading subtitle",
    category: "blocks",
    icon: Heading2,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleHeading({ level: 2 }).run(),
  },
  {
    id: "h3",
    label: "Heading 3",
    description: "Small subsection heading",
    keywords: "h3 heading",
    category: "blocks",
    icon: Heading3,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleHeading({ level: 3 }).run(),
  },
  {
    id: "bullet-list",
    label: "Bullet List",
    description: "Unordered list of items",
    keywords: "ul list bullets",
    category: "blocks",
    icon: List,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    id: "ordered-list",
    label: "Numbered List",
    description: "Sequential ordered steps",
    keywords: "ol numbered list steps",
    category: "blocks",
    icon: ListOrdered,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    id: "task-list",
    label: "Task Checklist",
    description: "Interactive checkboxes for action items",
    keywords: "todo checklist task checkbox",
    category: "blocks",
    icon: CheckSquare,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleTaskList().run(),
  },
  {
    id: "table",
    label: "Table (Custom Grid...)",
    description: "Choose rows, columns & header row interactively",
    keywords: "table grid rows columns",
    category: "blocks",
    icon: Table2,
    run: ({ range, openTablePicker }) => openTablePicker(range),
  },
  {
    id: "callout",
    label: "Callout Banner",
    description: "Highlighted info, tip, or warning note",
    keywords: "callout alert banner note",
    category: "blocks",
    icon: MessageSquareWarning,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleCallout("info").run(),
  },
  {
    id: "toggle",
    label: "Collapsible Toggle",
    description: "Expandable section for detailed notes",
    keywords: "toggle collapse details accordion",
    category: "blocks",
    icon: ChevronRightSquare,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setToggleBlock().run(),
  },
  {
    id: "code",
    label: "Code Block",
    description: "Syntax-highlighted code snippet",
    keywords: "code snippet pre block",
    category: "blocks",
    icon: Code2,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    id: "math",
    label: "Math Equation",
    description: "KaTeX mathematical formula block",
    keywords: "math latex formula equation",
    category: "blocks",
    icon: Sigma,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).insertMathBlock().run(),
  },
  {
    id: "divider",
    label: "Divider Line",
    description: "Horizontal visual separator",
    keywords: "hr line divider separator",
    category: "blocks",
    icon: Minus,
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
];

function detectSlashMatch(editor: Editor): SlashMatch | null {
  const { selection } = editor.state;
  if (!selection.empty) return null;
  if (editor.isActive("codeBlock")) return null;

  const { $from } = selection;
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc");
  const match = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9 _-]{0,24})$/);
  if (!match || match.index === undefined) return null;

  const fullMatch = match[0];
  const leadingSpaces = fullMatch.startsWith("/") ? 0 : 1;
  const query = match[1] ?? "";
  const slashStartOffset = match.index + leadingSpaces;
  const blockStartPos = $from.start();
  const from = blockStartPos + slashStartOffset;
  const to = $from.pos;

  try {
    const coords = editor.view.coordsAtPos(to);
    return {
      from,
      to,
      query,
      top: Math.min(window.innerHeight - 320, coords.bottom + 8),
      left: Math.max(16, Math.min(window.innerWidth - 340, coords.left)),
    };
  } catch {
    return null;
  }
}

export function SlashCommandMenu({ editor, canEdit }: SlashCommandMenuProps) {
  const [match, setMatch] = useState<SlashMatch | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [aiMode, setAiMode] = useState<{
    action: "draft" | "outline" | "table";
    range: { from: number; to: number };
    position: { top: number; left: number };
  } | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [tablePickerRange, setTablePickerRange] = useState<{
    from: number;
    to: number;
  } | null>(null);

  const matchRef = useRef(match);
  matchRef.current = match;

  const filteredItems = useMemo(() => {
    if (!match) return [];
    const q = match.query.trim().toLowerCase();
    if (!q) return SLASH_ITEMS;
    return SLASH_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [match]);

  useEffect(() => {
    setActiveIndex(0);
  }, [match?.query, filteredItems.length]);

  useEffect(() => {
    if (!editor || !canEdit) {
      setMatch(null);
      return;
    }

    const sync = () => {
      if (aiMode) return;
      setMatch(detectSlashMatch(editor));
    };

    editor.on("selectionUpdate", sync);
    editor.on("update", sync);
    return () => {
      editor.off("selectionUpdate", sync);
      editor.off("update", sync);
    };
  }, [editor, canEdit, aiMode]);

  useEffect(() => {
    if (!editor || !canEdit || !match) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!matchRef.current || filteredItems.length === 0) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        event.stopPropagation();
        setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        setActiveIndex(
          (prev) => (prev - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        const chosen = filteredItems[activeIndex];
        if (chosen && matchRef.current) {
          executeItem(chosen, matchRef.current);
        }
      } else if (event.key === "Escape") {
        event.preventDefault();
        setMatch(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, canEdit, match, filteredItems, activeIndex]);

  function executeItem(item: SlashItem, currentMatch: SlashMatch) {
    if (!editor) return;
    item.run({
      editor,
      range: { from: currentMatch.from, to: currentMatch.to },
      openAiPrompt: (action) => {
        setAiMode({
          action,
          range: { from: currentMatch.from, to: currentMatch.to },
          position: { top: currentMatch.top, left: currentMatch.left },
        });
        setAiPrompt("");
        setMatch(null);
      },
      openTablePicker: (range) => {
        setTablePickerRange(range);
        setMatch(null);
      },
    });
    if (item.category !== "ai") {
      setMatch(null);
    }
  }

  async function handleRunAi() {
    if (!editor || !aiMode || !aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    try {
      const response = await aiApi.assist({
        action: aiMode.action,
        text: aiPrompt.trim(),
        prompt: aiPrompt.trim(),
      });
      editor
        .chain()
        .focus()
        .deleteRange(aiMode.range)
        .insertContent(response.result)
        .run();
      setAiMode(null);
      setAiPrompt("");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "AI generation failed"
      );
    } finally {
      setAiLoading(false);
    }
  }

  if (aiMode) {
    return (
      <div
        role="dialog"
        aria-label="Mawlio AI slash prompt"
        style={{ top: aiMode.position.top, left: aiMode.position.left }}
        className="fixed z-50 w-80 rounded-xl border border-primary/35 bg-popover p-3 shadow-xl"
      >
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Sparkles className="size-3.5" />
          <span>
            {aiMode.action === "outline"
              ? "Generate AI Outline"
              : aiMode.action === "table"
                ? "Generate AI Table"
                : "Draft with Mawlio AI"}
          </span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRunAi();
          }}
          className="space-y-2"
        >
          <Input
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe what to write or structure..."
            aria-label="Mawlio AI prompt"
            autoFocus
            disabled={aiLoading}
            className="h-8 text-xs"
          />
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              disabled={aiLoading}
              onClick={() => {
                setAiMode(null);
                editor?.commands.focus();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="xs"
              disabled={aiLoading || !aiPrompt.trim()}
              className="gap-1"
            >
              {aiLoading ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Sparkles className="size-3" />
              )}
              Insert
            </Button>
          </div>
        </form>
      </div>
    );
  }

  if (tablePickerRange && editor) {
    return (
      <TableInsertDialog
        open={Boolean(tablePickerRange)}
        onOpenChange={(open) => {
          if (!open) setTablePickerRange(null);
        }}
        onInsert={({ rows, cols, withHeaderRow }) => {
          editor
            .chain()
            .focus()
            .deleteRange(tablePickerRange)
            .insertTable({ rows, cols, withHeaderRow })
            .run();
          setTablePickerRange(null);
        }}
      />
    );
  }

  if (!match || filteredItems.length === 0) {
    return null;
  }

  return (
    <div
      role="listbox"
      aria-label="Slash commands"
      style={{ top: match.top, left: match.left }}
      className="fixed z-50 max-h-72 w-80 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl"
    >
      <p className="px-2 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        Commands &amp; Mawlio AI
      </p>
      {filteredItems.map((item, idx) => {
        const Icon = item.icon;
        const selected = idx === activeIndex;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={selected}
            onMouseDown={(e) => {
              e.preventDefault();
              executeItem(item, match);
            }}
            className={cn(
              "flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors",
              selected ? "bg-accent text-accent-foreground" : "hover:bg-muted/60"
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border",
                item.category === "ai"
                  ? "border-primary/35 bg-primary/12 text-primary"
                  : "border-border/70 bg-background text-muted-foreground"
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">
                {item.label}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {item.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
