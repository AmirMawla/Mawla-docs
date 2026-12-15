"use client";

import { useState } from "react";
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

interface DeleteDocumentDialogProps {
  document: DocumentListItemDTO | null;
  permanent?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string, permanent?: boolean) => Promise<boolean>;
}

export function DeleteDocumentDialog({
  document,
  permanent = false,
  onOpenChange,
  onConfirm,
}: DeleteDocumentDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    if (!document || isDeleting) return;
    setIsDeleting(true);
    const ok = await onConfirm(document.id, permanent);
    setIsDeleting(false);
    if (ok) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {permanent ? "Delete document forever" : "Move document to Trash"}
          </DialogTitle>
          <DialogDescription>
            {permanent ? (
              <>
                Are you sure you want to permanently delete{" "}
                <span className="font-semibold text-foreground">
                  &ldquo;{document?.title}&rdquo;
                </span>
                ? This action cannot be undone and removes all versions and
                comments.
              </>
            ) : (
              <>
                Move{" "}
                <span className="font-semibold text-foreground">
                  &ldquo;{document?.title}&rdquo;
                </span>{" "}
                to Trash? You can restore it anytime from the Trash tab.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
