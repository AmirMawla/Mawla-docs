"use client";

import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { AlertTriangle, Info, Lightbulb, ShieldAlert } from "lucide-react";
import type { CalloutVariant } from "@/lib/tiptap/callout-extension";
import { cn } from "@/lib/utils";

const VARIANT_META: Record<
  CalloutVariant,
  { label: string; icon: typeof Info; accent: string }
> = {
  info: {
    label: "Info",
    icon: Info,
    accent: "border-sky-500/40 bg-sky-500/8 text-sky-600 dark:text-sky-400",
  },
  tip: {
    label: "Tip",
    icon: Lightbulb,
    accent:
      "border-emerald-500/40 bg-emerald-500/8 text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    label: "Warning",
    icon: AlertTriangle,
    accent:
      "border-amber-500/45 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  danger: {
    label: "Alert",
    icon: ShieldAlert,
    accent: "border-rose-500/45 bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
};

export function CalloutNodeView({
  node,
  updateAttributes,
  editor,
}: NodeViewProps) {
  const variant = ((node.attrs.variant as CalloutVariant) ||
    "info") as CalloutVariant;
  const meta = VARIANT_META[variant] ?? VARIANT_META.info;
  const Icon = meta.icon;

  return (
    <NodeViewWrapper
      data-callout={variant}
      className={cn(
        "mawlio-callout my-4 rounded-lg border border-l-4 px-4 py-3",
        meta.accent
      )}
    >
      <div
        contentEditable={false}
        className="mb-1.5 flex items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <Icon className="size-3.5" />
          {meta.label}
        </span>

        {editor.isEditable && (
          <div className="flex items-center gap-1">
            {(Object.keys(VARIANT_META) as CalloutVariant[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => updateAttributes({ variant: key })}
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-medium capitalize transition-colors",
                  variant === key
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {VARIANT_META[key].label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="text-foreground">
        <NodeViewContent />
      </div>
    </NodeViewWrapper>
  );
}

