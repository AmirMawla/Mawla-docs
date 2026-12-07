"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { DocumentListItemDTO } from "@/domain/types";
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

interface RenameDocumentDialogProps {
  document: DocumentListItemDTO | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string, title: string) => Promise<boolean>;
}

export function RenameDocumentDialog({
  document,
  onOpenChange,
  onConfirm,
}: RenameDocumentDialogProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (document) {
      setTitle(document.title);
      setError(null);
      setIsSaving(false);
    }
  }, [document]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!document || isSaving) return;

    const trimmed = title.trim();
    if (!trimmed) {
      setError("Title cannot be empty.");
      return;
    }
    if (trimmed.length > 120) {
      setError("Title must be 120 characters or fewer.");
      return;
    }

    setIsSaving(true);
    setError(null);
    const ok = await onConfirm(document.id, trimmed);
    setIsSaving(false);
    if (ok) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename document</DialogTitle>
            <DialogDescription>
              Enter a new title between 1 and 120 characters.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Input
              autoFocus
              value={title}
              maxLength={120}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Document title"
              aria-label="Document title"
              aria-invalid={error ? true : undefined}
            />
            {error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
