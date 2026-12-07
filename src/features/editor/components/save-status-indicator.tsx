"use client";

import { AlertTriangle, CheckCircle2, Cloud, Loader2 } from "lucide-react";
import type { SaveStatus } from "@/features/editor/hooks/use-document-autosave";

interface SaveStatusIndicatorProps {
  status: SaveStatus;
  onRetry: () => void;
}

export function SaveStatusIndicator({
  status,
  onRetry,
}: SaveStatusIndicatorProps) {
  return (
    <div
      aria-live="polite"
      className="flex items-center gap-1.5 text-xs text-muted-foreground"
    >
      {status === "saving" && (
        <>
          <Loader2 className="size-3.5 animate-spin text-primary" />
          <span className="hidden sm:inline">Saving...</span>
        </>
      )}

      {status === "saved" && (
        <>
          <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="hidden sm:inline">All changes saved</span>
        </>
      )}

      {status === "unsaved" && (
        <>
          <Cloud className="size-3.5 text-amber-600 dark:text-amber-400" />
          <span className="hidden sm:inline">Unsaved changes</span>
        </>
      )}

      {status === "error" && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-destructive transition-colors duration-150 hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <AlertTriangle className="size-3.5" />
          <span>Save failed - Retry</span>
        </button>
      )}
    </div>
  );
}
