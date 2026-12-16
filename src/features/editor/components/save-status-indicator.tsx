"use client";

import { AlertTriangle, CheckCircle2, Cloud, Loader2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
      className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground"
    >
      {status === "saving" && (
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap" />
            }
          >
            <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
            <span className="hidden xl:inline">Saving...</span>
          </TooltipTrigger>
          <TooltipContent>Saving changes...</TooltipContent>
        </Tooltip>
      )}

      {status === "saved" && (
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap" />
            }
          >
            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden xl:inline">All changes saved</span>
          </TooltipTrigger>
          <TooltipContent>All changes saved</TooltipContent>
        </Tooltip>
      )}

      {status === "unsaved" && (
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap" />
            }
          >
            <Cloud className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="hidden xl:inline">Unsaved changes</span>
          </TooltipTrigger>
          <TooltipContent>Unsaved changes</TooltipContent>
        </Tooltip>
      )}

      {status === "error" && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 font-medium text-destructive transition-colors duration-150 hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <AlertTriangle className="size-3.5 shrink-0" />
          <span className="hidden sm:inline">Save failed - Retry</span>
          <span className="sm:hidden">Retry</span>
        </button>
      )}
    </div>
  );
}
