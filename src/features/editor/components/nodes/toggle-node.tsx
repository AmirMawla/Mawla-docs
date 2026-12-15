"use client";

import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ToggleNodeView({
  node,
  updateAttributes,
  editor,
}: NodeViewProps) {
  const isOpen = node.attrs.open !== false;
  const summary =
    typeof node.attrs.summary === "string"
      ? node.attrs.summary
      : "Toggle section";

  return (
    <NodeViewWrapper
      data-toggle="true"
      className="mawlio-toggle-block my-4 rounded-lg border border-border bg-muted/25 px-3.5 py-2.5"
    >
      <div contentEditable={false} className="flex items-center gap-2">
        <button
          type="button"
          aria-label={isOpen ? "Collapse section" : "Expand section"}
          onClick={() => updateAttributes({ open: !isOpen })}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {isOpen ? (
            <ChevronDown className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          )}
        </button>

        {editor.isEditable ? (
          <input
            type="text"
            value={summary}
            aria-label="Toggle title"
            onChange={(e) => updateAttributes({ summary: e.target.value })}
            placeholder="Toggle heading..."
            className="w-full bg-transparent text-sm font-semibold text-foreground focus:outline-none"
          />
        ) : (
          <span className="text-sm font-semibold text-foreground">
            {summary}
          </span>
        )}
      </div>

      <div className={cn("mt-2 pl-7", !isOpen && "hidden")}>
        <NodeViewContent />
      </div>
    </NodeViewWrapper>
  );
}

