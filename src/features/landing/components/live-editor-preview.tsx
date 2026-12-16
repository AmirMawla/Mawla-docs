"use client";

import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import Highlight from "@tiptap/extension-highlight";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Check,
  Eye,
  FilePenLine,
  GitPullRequest,
  Highlighter,
  Italic,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalloutNode } from "@/lib/tiptap/callout-extension";
import { CommentHighlight } from "@/lib/tiptap/comment-highlight-extension";
import {
  collectSuggestions,
  type EditorMode,
  SuggestingExtension,
} from "@/lib/tiptap/suggestion-extension";
import { cn } from "@/lib/utils";
import "@/styles/editor.css";

const DEMO_INITIAL_HTML = `<h2>Q1 Architecture Sync — Edge CRDT Engine</h2>
<p>Teams collaborate simultaneously using <span data-comment-id="demo_c1" class="mawlio-comment-highlight">delta-compressed Yjs updates</span> persisted over both WebSockets and serverless HTTP endpoints.</p>
<aside data-callout="info" class="mawlio-callout mawlio-callout--info"><p>Try typing right here, switch to <strong>Suggesting</strong> mode above, or simulate a teammate edit.</p></aside>`;

export function LiveEditorPreview() {
  const [mode, setMode] = useState<EditorMode>("editing");
  const [paperSize, setPaperSize] = useState<"letter" | "a4">("letter");
  const [suggestionTick, setSuggestionTick] = useState(0);
  const [aiPolished, setAiPolished] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Highlight.configure({ multicolor: true }),
      CalloutNode,
      CommentHighlight,
      SuggestingExtension,
    ],
    content: DEMO_INITIAL_HTML,
    editorProps: {
      attributes: {
        class: "mawlio-editor min-h-[230px] focus:outline-none text-sm leading-relaxed",
        "aria-label": "Interactive Mawlio demo editor",
      },
    },
    onUpdate: () => {
      setSuggestionTick((n) => n + 1);
    },
  });

  const activeSuggestions =
    editor && suggestionTick >= 0 ? collectSuggestions(editor.state.doc) : [];

  function handleModeSwitch(nextMode: EditorMode) {
    setMode(nextMode);
    if (!editor) return;
    editor.commands.setSuggestingUser({
      id: "demo-visitor",
      name: "You",
    });
    editor.commands.setEditorMode(nextMode);
  }

  function handleSimulateCollaborator() {
    if (!editor) return;
    const markType = editor.state.schema.marks.suggestion;
    if (!markType) return;
    const endPos = Math.max(1, editor.state.doc.content.size - 1);
    const id = `demo_sug_${Date.now().toString(36)}`;
    const tr = editor.state.tr;
    tr.insertText(" (sub-30ms p95 sync verified)", endPos);
    tr.addMark(
      endPos,
      endPos + " (sub-30ms p95 sync verified)".length,
      markType.create({
        suggestionId: id,
        type: "ins",
        authorId: "sara",
        authorName: "Sara",
      })
    );
    editor.view.dispatch(tr);
    setSuggestionTick((n) => n + 1);
  }

  function handleAiPolishDemo() {
    if (!editor) return;
    if (!aiPolished) {
      editor
        .chain()
        .focus()
        .insertContent(
          `<p><strong>Mawlio AI Summary:</strong> Seamless real-time collaboration backed by strict role policies, multi-page typography, and instant multi-format exports.</p>`
        )
        .run();
      setAiPolished(true);
    } else {
      editor.commands.undo();
      setAiPolished(false);
    }
    setSuggestionTick((n) => n + 1);
  }

  return (
    <div className="relative">
      {/* Subtle floating collaborator presence badges */}
      <div
        aria-hidden="true"
        className="mawlio-float-slow pointer-events-none absolute -top-3.5 right-10 z-20 hidden items-center gap-1.5 rounded-full border border-teal-500/35 bg-background/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-md backdrop-blur-md xl:inline-flex"
      >
        <span className="size-2 rounded-full bg-teal-500" />
        <span>Sara · Suggesting</span>
      </div>

      <div
        aria-hidden="true"
        className="mawlio-float-alt pointer-events-none absolute -bottom-3.5 left-10 z-20 hidden items-center gap-1.5 rounded-full border border-emerald-500/35 bg-background/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-md backdrop-blur-md xl:inline-flex"
      >
        <span className="size-2 rounded-full bg-emerald-500" />
        <span>Amir · Live CRDT</span>
      </div>

      <div
        className="relative overflow-hidden rounded-3xl border border-border/85 bg-card shadow-[0_28px_80px_-28px_rgba(15,35,32,0.24)] ring-1 ring-black/[0.03] dark:shadow-[0_28px_80px_-28px_rgba(0,0,0,0.72)] dark:ring-white/[0.04]"
        aria-label="Live interactive document studio preview"
      >
        {/* Animated top edge sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
        >
          <div className="mawlio-beam-slide h-full w-1/3 bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
        </div>
      {/* Top Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-rose-400/80" />
            <span className="size-2.5 rounded-full bg-amber-400/80" />
            <span className="size-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="truncate text-xs font-medium text-foreground">
            Architecture Spec · Interactive Demo
          </span>
          <Badge variant="secondary" className="hidden h-5 px-1.5 font-mono text-[10px] sm:inline-flex">
            {paperSize === "letter" ? '8.5" × 11"' : "A4"}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Live Presence Simulation Pill */}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
            <Users className="size-3" />
            2 live
          </span>

          {/* Mode Toggle */}
          <div className="inline-flex items-center rounded-lg border border-border/80 bg-background p-0.5">
            {(
              [
                { id: "editing", label: "Edit", icon: FilePenLine },
                { id: "suggesting", label: "Suggest", icon: GitPullRequest },
                { id: "viewing", label: "View", icon: Eye },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeSwitch(item.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-background/85 px-4 py-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Demo bold"
            disabled={mode === "viewing"}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className="size-7"
          >
            <Bold className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Demo italic"
            disabled={mode === "viewing"}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className="size-7"
          >
            <Italic className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Demo highlight"
            disabled={mode === "viewing"}
            onClick={() =>
              editor?.chain().focus().toggleHighlight({ color: "#fef08a" }).run()
            }
            className="size-7"
          >
            <Highlighter className="size-3.5" />
          </Button>
          <div className="mx-1 h-4 w-px bg-border" />
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() =>
              setPaperSize((p) => (p === "letter" ? "a4" : "letter"))
            }
            className="h-7 px-2 font-mono text-[11px]"
          >
            Page: {paperSize === "letter" ? "Letter" : "A4"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleSimulateCollaborator}
            className="h-7 gap-1 px-2 text-[11px]"
          >
            <GitPullRequest className="size-3 text-teal-600 dark:text-teal-400" />
            Simulate Peer Suggestion
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={handleAiPolishDemo}
            className="h-7 gap-1 bg-primary/12 px-2 text-[11px] font-semibold text-primary hover:bg-primary/20"
          >
            <Sparkles className="size-3" />
            {aiPolished ? "Undo AI Summary" : "Insert AI Summary"}
          </Button>
        </div>
      </div>

      {/* Live Paper Sheet + Side Annotation Preview */}
      <div className="grid bg-[var(--doc-canvas)] p-4 sm:p-6 lg:grid-cols-[1fr_240px] lg:gap-5">
        <div
          className={cn(
            "mx-auto w-full rounded-lg border border-[var(--doc-paper-border)] bg-[var(--doc-paper)] px-6 py-5 shadow-xs transition-all duration-200 sm:px-8 sm:py-7",
            paperSize === "a4" ? "max-w-[660px]" : "max-w-[690px]"
          )}
        >
          <EditorContent editor={editor} />
        </div>

        <div className="mt-4 space-y-3 lg:mt-0">
          {/* Anchored Comment Card */}
          <div className="rounded-xl border border-border/80 bg-card p-3 text-xs shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <MessageSquare className="size-3.5 text-amber-600 dark:text-amber-400" />
                Inline Comment
              </span>
              <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                Open
              </Badge>
            </div>
            <p className="mt-1.5 rounded bg-amber-500/10 px-2 py-1 text-[11px] italic text-muted-foreground">
              &ldquo;delta-compressed Yjs updates&rdquo;
            </p>
            <p className="mt-2 text-xs text-foreground/90">
              <strong className="font-medium">Sara:</strong> Verified failover
              from WS to serverless HTTP works seamlessly.
            </p>
          </div>

          {/* Pending Tracked Suggestions */}
          {activeSuggestions.length > 0 && (
            <div className="rounded-xl border border-teal-500/35 bg-card p-3 text-xs shadow-2xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-teal-700 dark:text-teal-300">
                  Tracked Changes ({activeSuggestions.length})
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Accept demo suggestion"
                    onClick={() => {
                      editor?.commands.acceptAllSuggestions();
                      setSuggestionTick((n) => n + 1);
                    }}
                    className="size-6 text-emerald-600 hover:bg-emerald-500/15"
                  >
                    <Check className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Reject demo suggestion"
                    onClick={() => {
                      editor?.commands.rejectAllSuggestions();
                      setSuggestionTick((n) => n + 1);
                    }}
                    className="size-6 text-destructive hover:bg-destructive/15"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              </div>
              <p className="line-clamp-2 text-[11px] text-muted-foreground">
                {activeSuggestions[0]?.authorName}: &ldquo;
                {activeSuggestions[0]?.text.trim()}&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
