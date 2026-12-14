"use client";

import { useEffect, useState } from "react";
import { Settings2 } from "lucide-react";
import {
  DEFAULT_PAGE_SETUP,
  type DocumentPageSetup,
  MARGIN_PRESETS_PX,
  PAGE_DIMENSIONS_PX,
  type PageMarginPreset,
  type PageOrientation,
  type PageSizeKey,
} from "@/domain/page-setup";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface PageSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: DocumentPageSetup;
  canEdit: boolean;
  onSave: (next: DocumentPageSetup) => Promise<void>;
}

export function PageSetupDialog({
  open,
  onOpenChange,
  value,
  canEdit,
  onSave,
}: PageSetupDialogProps) {
  const [draft, setDraft] = useState<DocumentPageSetup>(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(value);
    }
  }, [open, value]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    try {
      await onSave(draft);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="size-4 text-primary" />
            Page Setup
          </DialogTitle>
          <DialogDescription>
            Configure paper size, orientation, margins, and running headers or footers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="page-size-select" className="text-xs font-medium text-foreground">Paper size</label>
            <select
              id="page-size-select"
              disabled={!canEdit}
              value={draft.pageSize}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  pageSize: e.target.value as PageSizeKey,
                }))
              }
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              {(Object.keys(PAGE_DIMENSIONS_PX) as PageSizeKey[]).map((key) => (
                <option key={key} value={key}>
                  {PAGE_DIMENSIONS_PX[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">Orientation</span>
            <div className="grid grid-cols-2 gap-2">
              {(["portrait", "landscape"] as PageOrientation[]).map((orient) => (
                <button
                  key={orient}
                  type="button"
                  disabled={!canEdit}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, orientation: orient }))
                  }
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors",
                    draft.orientation === orient
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {orient}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="margin-preset-select" className="text-xs font-medium text-foreground">Margins</label>
            <select
              id="margin-preset-select"
              disabled={!canEdit}
              value={draft.marginPreset}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  marginPreset: e.target.value as PageMarginPreset,
                }))
              }
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              {(Object.keys(MARGIN_PRESETS_PX) as PageMarginPreset[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {MARGIN_PRESETS_PX[key].label}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="header-text-input" className="text-xs font-medium text-foreground">Running header (optional)</label>
            <Input
              id="header-text-input"
              disabled={!canEdit}
              maxLength={120}
              value={draft.headerText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, headerText: e.target.value }))
              }
              placeholder="e.g. Mawlio Engineering RFC"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="footer-text-input" className="text-xs font-medium text-foreground">Running footer (optional)</label>
            <Input
              id="footer-text-input"
              disabled={!canEdit}
              maxLength={120}
              value={draft.footerText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, footerText: e.target.value }))
              }
              placeholder="e.g. Confidential — Internal Draft"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={draft.showPageNumbers}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  showPageNumbers: e.target.checked,
                }))
              }
              className="size-4 accent-primary"
            />
            <span>Show page numbers</span>
          </label>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!canEdit}
              onClick={() => setDraft({ ...DEFAULT_PAGE_SETUP })}
            >
              Reset defaults
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              {canEdit && (
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? "Saving..." : "Apply"}
                </Button>
              )}
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
