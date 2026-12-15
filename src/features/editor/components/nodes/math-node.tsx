"use client";

import { useMemo, useState } from "react";
import katex from "katex";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Check, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

function renderKatexHtml(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex || "\\text{Equation}", {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return latex;
  }
}

export function MathNodeView({
  node,
  updateAttributes,
  editor,
  selected,
}: NodeViewProps) {
  const isBlock = node.type.name === "mathBlock";
  const currentLatex =
    typeof node.attrs.latex === "string" ? node.attrs.latex : "E = mc^2";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(currentLatex);

  const html = useMemo(
    () => renderKatexHtml(editing ? draft : currentLatex, isBlock),
    [currentLatex, draft, editing, isBlock]
  );

  function save() {
    updateAttributes({ latex: draft.trim() || "E = mc^2" });
    setEditing(false);
  }

  return (
    <NodeViewWrapper
      as={isBlock ? "div" : "span"}
      contentEditable={false}
      className={cn(
        isBlock
          ? "mawlio-math-block my-4 flex flex-col items-center justify-center rounded-lg border border-border/80 bg-muted/30 px-4 py-3"
          : "mawlio-math-inline inline-flex items-center gap-1 rounded bg-muted/45 px-1.5 py-0.5 align-middle",
        selected && "ring-2 ring-primary/70"
      )}
    >
      {editing && editor.isEditable ? (
        <div
          className={cn(
            "flex w-full flex-col gap-2",
            !isBlock && "min-w-[240px] p-1"
          )}
        >
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={draft}
              aria-label="LaTeX equation"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  save();
                } else if (e.key === "Escape") {
                  setDraft(currentLatex);
                  setEditing(false);
                }
              }}
              className="w-full rounded border border-border bg-background px-2 py-1 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              type="button"
              onClick={save}
              aria-label="Apply equation"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground"
            >
              <Check className="size-3.5" />
            </button>
          </div>
          <div
            className="overflow-x-auto text-center text-sm"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      ) : (
        <span
          role={editor.isEditable ? "button" : undefined}
          tabIndex={editor.isEditable ? 0 : undefined}
          title={editor.isEditable ? "Click to edit LaTeX equation" : currentLatex}
          onClick={() => {
            if (!editor.isEditable) return;
            setDraft(currentLatex);
            setEditing(true);
          }}
          className={cn(
            "inline-flex items-center gap-1.5 overflow-x-auto",
            editor.isEditable && "cursor-pointer"
          )}
        >
          <span dangerouslySetInnerHTML={{ __html: html }} />
          {editor.isEditable && isBlock && (
            <Pencil className="size-3 shrink-0 text-muted-foreground opacity-60" />
          )}
        </span>
      )}
    </NodeViewWrapper>
  );
}

