"use client";

import { useMemo, useState } from "react";
import { AlertCircle, History, Loader2, RotateCcw, Search } from "lucide-react";
import { canEdit } from "@/domain/policies/document.policy";
import type { DocumentDTO, Role } from "@/domain/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { VersionPreview } from "@/features/history/components/version-preview";
import { useVersionHistory } from "@/features/history/hooks/use-version-history";
import { describeVersion } from "@/features/history/utils/version-helpers";
import {
  formatExactDate,
  formatRelativeTime,
} from "@/lib/format/date";
import { cn } from "@/lib/utils";

interface VersionHistorySheetProps {
  documentId: string;
  effectiveRole: Role;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFlushPending: () => Promise<boolean>;
  onRestored: (document: DocumentDTO) => void;
}

export function VersionHistorySheet({
  documentId,
  effectiveRole,
  open,
  onOpenChange,
  onFlushPending,
  onRestored,
}: VersionHistorySheetProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const editable = canEdit(effectiveRole);

  const {
    versions,
    selectedId,
    selectedSummary,
    selectedVersion,
    isLoadingList,
    isLoadingPreview,
    isRestoring,
    listError,
    previewError,
    announcement,
    selectVersion,
    refreshList,
    loadAllVersions,
    versionLimit,
    restoreSelected,
  } = useVersionHistory({ documentId, open });

  const filteredVersions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return versions;
    return versions.filter((v) => {
      const desc = describeVersion(v.summary).label.toLowerCase();
      return (
        desc.includes(q) ||
        v.createdBy.name.toLowerCase().includes(q) ||
        formatExactDate(v.createdAt).toLowerCase().includes(q)
      );
    });
  }, [versions, searchQuery]);

  const isCurrentSelected =
    versions.length > 0 && selectedId === versions[0].id;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          size="wide"
          className="gap-0 p-0"
        >
          <SheetHeader className="shrink-0 border-b border-border/80 px-5 py-4 pr-12">
            <SheetTitle className="flex items-center gap-2">
              <History className="size-4 text-primary" />
              Version history
            </SheetTitle>
            <SheetDescription>
              Inspect previous snapshots and restore an earlier version safely.
            </SheetDescription>
          </SheetHeader>

          <span aria-live="polite" className="sr-only">
            {announcement}
          </span>

          {listError ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <AlertCircle className="size-6 text-destructive" />
              <p className="text-sm text-muted-foreground">{listError}</p>
              <Button variant="outline" size="sm" onClick={() => void refreshList()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[270px_minmax(0,1fr)]">
              <div className="flex max-h-60 min-h-0 flex-col border-b border-border/70 md:max-h-none md:border-r md:border-b-0">
                <div className="shrink-0 space-y-2 border-b border-border/60 p-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter versions..."
                      aria-label="Filter version history"
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>
                      {filteredVersions.length} version
                      {filteredVersions.length === 1 ? "" : "s"}
                    </span>
                    {versions.length >= versionLimit && versionLimit < 500 && (
                      <button
                        type="button"
                        onClick={loadAllVersions}
                        className="font-medium text-primary hover:underline"
                      >
                        Load older
                      </button>
                    )}
                  </div>
                </div>

                <ScrollArea className="min-h-0 flex-1">
                  <div className="space-y-1 p-3" role="listbox" aria-label="Document versions">
                    {isLoadingList ? (
                      Array.from({ length: 4 }, (_, i) => (
                        <div
                          key={i}
                          className="space-y-2 rounded-lg border border-border/60 p-3"
                        >
                          <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
                          <div className="h-3 w-32 animate-pulse rounded bg-muted/70" />
                        </div>
                      ))
                    ) : filteredVersions.length === 0 ? (
                      <p className="px-2 py-8 text-center text-xs text-muted-foreground">
                        {versions.length === 0
                          ? "No versions recorded yet."
                          : "No versions match your filter."}
                      </p>
                    ) : (
                      filteredVersions.map((ver) => {
                        const isSelected = ver.id === selectedId;
                        const isCurrent = versions[0]?.id === ver.id;
                        const desc = describeVersion(ver.summary);

                        return (
                          <div
                            key={ver.id}
                            className={cn(
                              "group relative rounded-lg border transition-colors duration-150",
                              isSelected
                                ? "border-primary/50 bg-accent"
                                : "border-transparent hover:bg-muted/60"
                            )}
                          >
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => selectVersion(ver.id)}
                              className="w-full p-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <span className="text-xs font-medium text-foreground" />
                                    }
                                  >
                                    {formatRelativeTime(ver.createdAt)}
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    {formatExactDate(ver.createdAt)}
                                  </TooltipContent>
                                </Tooltip>
                                {isCurrent ? (
                                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                    Current
                                  </Badge>
                                ) : (
                                  editable && (
                                    <span
                                      role="button"
                                      tabIndex={0}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        selectVersion(ver.id);
                                        setConfirmOpen(true);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          selectVersion(ver.id);
                                          setConfirmOpen(true);
                                        }
                                      }}
                                      className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                                    >
                                      <RotateCcw className="size-2.5" />
                                      Restore
                                    </span>
                                  )
                                )}
                              </div>

                              <Badge
                                variant="outline"
                                className={cn("mt-1.5 h-5 max-w-full truncate text-[10px]", desc.className)}
                              >
                                {desc.label}
                              </Badge>

                              <div className="mt-2 flex items-center gap-1.5">
                                <UserAvatar
                                  name={ver.createdBy.name}
                                  image={ver.createdBy.image}
                                  avatarColor={ver.createdBy.avatarColor}
                                  size="sm"
                                  className="size-4"
                                />
                                <span className="truncate text-[11px] text-muted-foreground">
                                  {ver.createdBy.name}
                                </span>
                              </div>
                            </button>
                          </div>
                        );
                      })
                    )}
                    {versions.length === 1 && !isLoadingList && (
                      <p className="mt-2 rounded-lg border border-dashed border-border/70 px-2.5 py-2 text-[11px] text-muted-foreground">
                        Auto-checkpoints save every 2 min while editing, or click Save version anytime to snapshot.
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </div>

              <div className="flex min-h-0 min-w-0 flex-col bg-muted/25">
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background/80 px-4 py-2.5">
                  <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">
                    {selectedSummary
                      ? `Preview · ${formatExactDate(selectedSummary.createdAt)}`
                      : "Select a version"}
                  </span>

                  {editable ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        !selectedVersion || isCurrentSelected || isRestoring
                      }
                      onClick={() => setConfirmOpen(true)}
                      className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                    >
                      {isRestoring ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="size-3.5" />
                      )}
                      Restore this version
                    </Button>
                  ) : (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span className="shrink-0 cursor-not-allowed rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground opacity-70" />
                        }
                      >
                        Read-only
                      </TooltipTrigger>
                      <TooltipContent>
                        Viewers cannot restore previous versions
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>

                <ScrollArea className="min-h-0 flex-1 p-4">
                  {isLoadingPreview ? (
                    <div className="space-y-3 rounded-xl border border-border bg-card p-5">
                      <div className="h-6 w-1/2 animate-pulse rounded bg-muted" />
                      <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
                      <div className="h-4 w-4/5 animate-pulse rounded bg-muted/70" />
                    </div>
                  ) : previewError ? (
                    <div className="flex flex-col items-center gap-2 py-10 text-center">
                      <p className="text-sm text-muted-foreground">
                        {previewError}
                      </p>
                      {selectedId && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => selectVersion(selectedId)}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  ) : selectedVersion ? (
                    <VersionPreview
                      title={selectedVersion.title}
                      content={selectedVersion.content}
                    />
                  ) : null}
                </ScrollArea>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore this version?</AlertDialogTitle>
            <AlertDialogDescription>
              Restore to the version from{" "}
              {selectedSummary ? formatExactDate(selectedSummary.createdAt) : ""}{" "}
              by {selectedSummary?.createdBy.name}? Your current content is saved
              as a new version first, so nothing is lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRestoring}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isRestoring}
              onClick={async (e) => {
                e.preventDefault();
                const ok = await restoreSelected(onFlushPending, onRestored);
                if (ok) {
                  setConfirmOpen(false);
                  onOpenChange(false);
                }
              }}
            >
              {isRestoring ? "Restoring..." : "Restore version"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
