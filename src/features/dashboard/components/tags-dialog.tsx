"use client";

import { useEffect, useState } from "react";
import { Tag } from "lucide-react";
import type { DocumentListItemDTO } from "@/domain/types";
import { Badge } from "@/components/ui/badge";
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

interface TagsDialogProps {
  document: DocumentListItemDTO | null;
  onOpenChange: (open: boolean) => void;
  onSave: (doc: DocumentListItemDTO, tags: string[]) => Promise<boolean>;
}

export function TagsDialog({
  document,
  onOpenChange,
  onSave,
}: TagsDialogProps) {
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (document) {
      setDraft((document.tags ?? []).join(", "));
    }
  }, [document]);

  async function handleSubmit() {
    if (!document || saving) return;
    const tags = Array.from(
      new Set(
        draft
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length > 0 && t.length <= 24)
      )
    ).slice(0, 8);
    setSaving(true);
    const ok = await onSave(document, tags);
    setSaving(false);
    if (ok) onOpenChange(false);
  }

  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="size-4 text-primary" />
            Edit tags
          </DialogTitle>
          <DialogDescription>
            Add comma-separated labels for &ldquo;{document?.title}&rdquo; (max
            8 tags).
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="space-y-3"
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="rfc, q4, roadmap, design"
            aria-label="Document tags"
            autoFocus
          />

          <div className="flex flex-wrap gap-1.5">
            {draft
              .split(",")
              .map((t) => t.trim().toLowerCase())
              .filter(Boolean)
              .slice(0, 8)
              .map((tag) => (
                <Badge key={tag} variant="secondary" className="text-[11px]">
                  #{tag}
                </Badge>
              ))}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save tags"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
