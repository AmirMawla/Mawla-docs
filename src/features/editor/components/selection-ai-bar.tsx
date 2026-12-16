"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Check,
  CheckSquare,
  Code,
  Expand,
  FileText,
  Highlighter,
  Italic,
  Languages,
  ListChecks,
  Loader2,
  MessageSquarePlus,
  Minimize2,
  RefreshCw,
  Send,
  Sparkles,
  SpellCheck,
  Table2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  aiApi,
  type AiAssistClientRequest,
  ApiClientError,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface SelectionAiBarProps {
  editor: Editor | null;
  canEdit: boolean;
  onAddInlineComment?: () => void;
}

interface SelectionCoords {
  from: number;
  to: number;
  text: string;
  top: number;
  left: number;
}

interface AiPreviewState {
  request: AiAssistClientRequest;
  range: { from: number; to: number };
  originalText: string;
  result: string;
  isHtml: boolean;
  provider: string;
  position: { top: number; left: number };
}

const TONE_CHOICES = [
  { label: "Executive", value: "executive" },
  { label: "Concise", value: "concise" },
  { label: "Friendly", value: "friendly" },
  { label: "Technical", value: "technical" },
] as const;

const TRANSLATE_LANGUAGES = [
  "Arabic",
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Japanese",
] as const;

export function SelectionAiBar({
  editor,
  canEdit,
  onAddInlineComment,
}: SelectionAiBarProps) {
  const [selectionBox, setSelectionBox] = useState<SelectionCoords | null>(
    null
  );
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [preview, setPreview] = useState<AiPreviewState | null>(null);
  const aiMenuOpenRef = useRef(aiMenuOpen);
  aiMenuOpenRef.current = aiMenuOpen;

  useEffect(() => {
    if (!editor || !canEdit) {
      setSelectionBox(null);
      return;
    }

    const syncSelection = () => {
      if (preview || aiMenuOpenRef.current) return;
      const { from, to, empty } = editor.state.selection;
      if (empty || to <= from || editor.isActive("codeBlock") || editor.isActive("image")) {
        setSelectionBox(null);
        return;
      }

      const text = editor.state.doc.textBetween(from, to, " ").trim();
      if (text.length < 2) {
        setSelectionBox(null);
        return;
      }

      try {
        const start = editor.view.coordsAtPos(from);
        const end = editor.view.coordsAtPos(to);
        const centerX = (start.left + end.left) / 2;
        setSelectionBox({
          from,
          to,
          text,
          top: Math.max(114, start.top - 48),
          left: Math.max(16, Math.min(window.innerWidth - 360, centerX - 150)),
        });
      } catch {
        setSelectionBox(null);
      }
    };

    editor.on("selectionUpdate", syncSelection);
    return () => {
      editor.off("selectionUpdate", syncSelection);
    };
  }, [editor, canEdit, preview]);

  async function runAiAction(
    actionLabel: string,
    payload: Omit<AiAssistClientRequest, "text">,
    overrideRange?: { from: number; to: number },
    overrideText?: string,
    overridePosition?: { top: number; left: number }
  ) {
    const targetText = overrideText ?? selectionBox?.text ?? "";
    const targetRange =
      overrideRange ??
      (selectionBox ? { from: selectionBox.from, to: selectionBox.to } : null);
    const targetPos =
      overridePosition ??
      (selectionBox
        ? {
            top: Math.max(114, Math.min(window.innerHeight - 320, selectionBox.top + 42)),
            left: Math.max(16, Math.min(window.innerWidth - 440, selectionBox.left)),
          }
        : null);

    if (!targetText || !targetRange || !targetPos) return;

    setLoadingAction(actionLabel);
    try {
      const request: AiAssistClientRequest = {
        ...payload,
        text: targetText,
      };
      const res = await aiApi.assist(request);
      setAiMenuOpen(false);
      setCustomPrompt("");
      setPreview({
        request,
        range: targetRange,
        originalText: targetText,
        result: res.result,
        isHtml: res.isHtml,
        provider: res.provider,
        position: targetPos,
      });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Mawlio AI failed"
      );
    } finally {
      setLoadingAction(null);
    }
  }

  function applyPreview(mode: "replace" | "insert-below") {
    if (!editor || !preview) return;
    if (mode === "replace") {
      editor
        .chain()
        .focus()
        .setTextSelection(preview.range)
        .insertContent(preview.result)
        .run();
    } else {
      editor
        .chain()
        .focus()
        .setTextSelection(preview.range.to)
        .insertContent(
          preview.isHtml ? preview.result : `<p>${preview.result}</p>`
        )
        .run();
    }
    setPreview(null);
    setSelectionBox(null);
  }

  if (preview) {
    return (
      <div
        role="dialog"
        aria-label="Mawlio AI diff preview"
        style={{ top: preview.position.top, left: preview.position.left }}
        className="fixed z-50 w-[min(92vw,430px)] rounded-xl border border-primary/40 bg-popover p-3.5 shadow-2xl"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" />
            <span>Mawlio AI Suggestion</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Close AI preview"
            onClick={() => setPreview(null)}
            className="size-6"
          >
            <X className="size-3.5" />
          </Button>
        </div>

        <div className="space-y-2 text-xs">
          <div className="max-h-20 overflow-y-auto rounded-lg border border-rose-500/20 bg-rose-500/8 px-2.5 py-1.5 text-muted-foreground line-through">
            {preview.originalText}
          </div>
          <div className="max-h-48 overflow-y-auto rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-2 text-foreground">
            {preview.isHtml ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-xs"
                dangerouslySetInnerHTML={{ __html: preview.result }}
              />
            ) : (
              <p className="whitespace-pre-wrap leading-relaxed">
                {preview.result}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={loadingAction !== null}
            onClick={() =>
              void runAiAction(
                preview.request.action,
                preview.request,
                preview.range,
                preview.originalText,
                preview.position
              )
            }
            className="gap-1 text-[11px]"
          >
            <RefreshCw
              className={cn(
                "size-3",
                loadingAction !== null && "animate-spin"
              )}
            />
            Regenerate
          </Button>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => applyPreview("insert-below")}
              className="text-[11px]"
            >
              Insert below
            </Button>
            <Button
              type="button"
              size="xs"
              onClick={() => applyPreview("replace")}
              className="gap-1 text-[11px]"
            >
              <Check className="size-3" />
              Replace
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!editor || !selectionBox) {
    return null;
  }

  return (
    <div
      role="toolbar"
      aria-label="Selection formatting and AI toolbar"
      style={{ top: selectionBox.top, left: selectionBox.left }}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement | null)?.tagName !== "INPUT") {
          e.preventDefault();
        }
      }}
      className="fixed z-40 flex items-center gap-0.5 rounded-xl border border-border bg-popover/95 p-1 shadow-lg backdrop-blur-xs"
    >
      <Button
        type="button"
        variant={editor.isActive("bold") ? "secondary" : "ghost"}
        size="icon-xs"
        aria-label="Selection Bold"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className="size-7"
      >
        <Bold className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={editor.isActive("italic") ? "secondary" : "ghost"}
        size="icon-xs"
        aria-label="Selection Italic"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className="size-7"
      >
        <Italic className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={editor.isActive("code") ? "secondary" : "ghost"}
        size="icon-xs"
        aria-label="Selection Code"
        onClick={() => editor.chain().focus().toggleCode().run()}
        className="size-7"
      >
        <Code className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={editor.isActive("highlight") ? "secondary" : "ghost"}
        size="icon-xs"
        aria-label="Selection Highlight"
        onClick={() =>
          editor.chain().focus().toggleHighlight({ color: "#fef08a" }).run()
        }
        className="size-7"
      >
        <Highlighter className="size-3.5" />
      </Button>

      {onAddInlineComment && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Comment on selection"
          onClick={onAddInlineComment}
          className="size-7"
        >
          <MessageSquarePlus className="size-3.5" />
        </Button>
      )}

      <div className="mx-0.5 h-4 w-px bg-border" />

      <DropdownMenu open={aiMenuOpen} onOpenChange={setAiMenuOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="xs"
              variant="secondary"
              disabled={loadingAction !== null}
              aria-label="Ask Mawlio AI"
              className="h-7 gap-1 rounded-lg bg-primary/12 px-2 text-[11px] font-semibold text-primary hover:bg-primary/20"
            />
          }
        >
          {loadingAction ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Sparkles className="size-3" />
          )}
          Ask AI
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-72 p-2"
          onKeyDown={(e) => {
            if ((e.target as HTMLElement | null)?.tagName === "INPUT") {
              e.stopPropagation();
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customPrompt.trim() || loadingAction !== null) return;
              void runAiAction("custom", {
                action: "custom",
                prompt: customPrompt.trim(),
              });
            }}
            className="mb-2 flex items-center gap-1.5"
          >
            <Input
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Ask AI anything on selection..."
              aria-label="Custom AI instruction"
              disabled={loadingAction !== null}
              className="h-7 flex-1 text-xs"
            />
            <Button
              type="submit"
              size="icon-xs"
              disabled={loadingAction !== null || !customPrompt.trim()}
              aria-label="Run custom AI prompt"
              className="size-7 shrink-0"
            >
              {loadingAction === "custom" ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Send className="size-3" />
              )}
            </Button>
          </form>

          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 py-1 text-[10px] tracking-wider text-muted-foreground uppercase">
              Edit &amp; Improve
            </DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => void runAiAction("rewrite", { action: "rewrite" })}
              className="cursor-pointer gap-2 text-xs"
            >
              <Wand2 className="size-3.5 text-primary" />
              Improve &amp; polish writing
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void runAiAction("grammar", { action: "grammar" })}
              className="cursor-pointer gap-2 text-xs"
            >
              <SpellCheck className="size-3.5 text-primary" />
              Fix spelling &amp; grammar
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void runAiAction("shorten", { action: "shorten" })}
              className="cursor-pointer gap-2 text-xs"
            >
              <Minimize2 className="size-3.5 text-primary" />
              Make shorter
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void runAiAction("expand", { action: "expand" })}
              className="cursor-pointer gap-2 text-xs"
            >
              <Expand className="size-3.5 text-primary" />
              Expand with detail
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator className="my-1.5" />

          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 py-1 text-[10px] tracking-wider text-muted-foreground uppercase">
              Summarize &amp; Structure
            </DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() =>
                void runAiAction("summarize", { action: "summarize" })
              }
              className="cursor-pointer gap-2 text-xs"
            >
              <FileText className="size-3.5 text-primary" />
              Summarize key takeaways
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                void runAiAction("action_items", { action: "action_items" })
              }
              className="cursor-pointer gap-2 text-xs"
            >
              <CheckSquare className="size-3.5 text-primary" />
              Extract action items
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void runAiAction("table", { action: "table" })}
              className="cursor-pointer gap-2 text-xs"
            >
              <Table2 className="size-3.5 text-primary" />
              Convert into table
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator className="my-1.5" />

          <div className="space-y-1.5 px-1.5 py-1">
            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              <ListChecks className="size-3" />
              Change Tone
            </p>
            <div className="grid grid-cols-2 gap-1">
              {TONE_CHOICES.map((tone) => (
                <button
                  key={tone.value}
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() =>
                    void runAiAction("tone", {
                      action: "tone",
                      tone: tone.value,
                    })
                  }
                  className="rounded-md border border-border/70 bg-muted/35 px-2 py-1 text-left text-[11px] font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-accent"
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>

          <DropdownMenuSeparator className="my-1.5" />

          <div className="space-y-1.5 px-1.5 py-1">
            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              <Languages className="size-3" />
              Translate
            </p>
            <div className="flex flex-wrap gap-1">
              {TRANSLATE_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() =>
                    void runAiAction("translate", {
                      action: "translate",
                      language: lang,
                    })
                  }
                  className="rounded-md border border-border/70 bg-muted/35 px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-accent"
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
