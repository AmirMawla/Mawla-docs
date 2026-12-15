import {
  AlertCircle,
  Clock,
  FilePlus2,
  FolderOpen,
  SearchX,
  Share2,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type EmptyStateVariant =
  | "all"
  | "owned"
  | "shared"
  | "recent"
  | "starred"
  | "folder"
  | "trash"
  | "search"
  | "error";

interface EmptyStateProps {
  variant: EmptyStateVariant;
  errorMessage?: string | null;
  onCreateDocument?: () => void;
  onImportFile?: () => void;
  onClearSearch?: () => void;
  onRetry?: () => void;
}

export function EmptyState({
  variant,
  errorMessage,
  onCreateDocument,
  onImportFile,
  onClearSearch,
  onRetry,
}: EmptyStateProps) {
  if (variant === "error") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Couldn&apos;t load documents
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {errorMessage || "Something went wrong while fetching your workspace."}
        </p>
        {onRetry && (
          <Button onClick={onRetry} variant="outline" className="mt-4">
            Retry
          </Button>
        )}
      </div>
    );
  }

  if (variant === "search") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <SearchX className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          No matching documents
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Try a different keyword or clear your search filter.
        </p>
        {onClearSearch && (
          <Button onClick={onClearSearch} variant="outline" className="mt-4">
            Clear search
          </Button>
        )}
      </div>
    );
  }

  if (variant === "shared") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Share2 className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Nothing shared with you yet
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Documents shared by teammates will appear here with your Editor or
          Viewer permissions.
        </p>
      </div>
    );
  }

  if (variant === "starred") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Star className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          No starred documents
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Star important documents for instant one-click access here.
        </p>
      </div>
    );
  }

  if (variant === "recent") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Clock className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          No recent activity yet
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Documents edited in the last 7 days will show up here.
        </p>
      </div>
    );
  }

  if (variant === "trash") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Trash2 className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Trash is empty
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Deleted documents stay here safely until you restore or delete them permanently.
        </p>
      </div>
    );
  }

  const isOwnedOnly = variant === "owned";
  const isFolder = variant === "folder";

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FolderOpen className="size-5" />
      </div>
      <h2 className="text-base font-semibold text-foreground">
        {isFolder
          ? "This folder is empty"
          : isOwnedOnly
            ? "You don't own any documents yet"
            : "No documents yet"}
      </h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Create a fresh document or import an existing Markdown or text file to
        get started.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {onCreateDocument && (
          <Button onClick={onCreateDocument} className="gap-1.5">
            <FilePlus2 className="size-4" />
            New document
          </Button>
        )}
        {onImportFile && (
          <Button variant="outline" onClick={onImportFile} className="gap-1.5">
            <Upload className="size-4" />
            Import file
          </Button>
        )}
      </div>
    </div>
  );
}
