"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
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
import { ApiClientError, documentsApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMPORT_EXTENSIONS = [
  ".txt",
  ".md",
  ".markdown",
  ".html",
  ".htm",
  ".docx",
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateImportFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_IMPORT_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return "Unsupported file type. Supported: .txt, .md, .html, and .docx.";
  }
  if (file.size > MAX_BYTES) {
    return "File exceeds maximum allowed size of 5MB.";
  }
  return null;
}

interface ImportFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (doc: DocumentListItemDTO & { content: string }) => void;
}

export function ImportFileDialog({
  open,
  onOpenChange,
  onImported,
}: ImportFileDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  function resetState() {
    setSelectedFile(null);
    setError(null);
    setIsDragging(false);
    setIsUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && !isUploading) {
      resetState();
    }
    onOpenChange(nextOpen);
  }

  function handleFilePicked(file: File | undefined) {
    if (!file) return;
    const validationError = validateImportFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setError(null);
    setSelectedFile(file);
  }

  async function handleUpload() {
    if (!selectedFile || isUploading) return;
    const validationError = validateImportFile(selectedFile);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsUploading(true);
    setError(null);
    try {
      const { document } = await documentsApi.importFile(selectedFile);
      toast.success(`Imported "${document.title}"`);
      resetState();
      onOpenChange(false);
      onImported(document);
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : "Failed to import file";
      setError(message);
      setIsUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import document</DialogTitle>
          <DialogDescription>
            Supported: .txt, .md, .html, and .docx, up to 5 MB.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept=".txt,.md,.markdown,.html,.htm,.docx,text/plain,text/markdown,text/html,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          aria-label="Choose a .txt, .md, .html, or .docx file to import"
          onChange={(e) => handleFilePicked(e.target.files?.[0])}
        />

        <div
          role="button"
          tabIndex={0}
          aria-label="Drop a document file here or press Enter to browse"
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilePicked(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/25 hover:border-foreground/30 hover:bg-muted/40"
          )}
        >
          <UploadCloud className="mb-2 size-7 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">
            Drag and drop a file here
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Supported: .txt, .md, .html, and .docx, up to 5 MB
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Browse files
          </Button>
        </div>

        {selectedFile && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="size-4 shrink-0 text-primary" />
              <span className="truncate font-medium text-foreground">
                {selectedFile.name}
              </span>
              <span className="shrink-0 text-muted-foreground">
                ({formatBytes(selectedFile.size)})
              </span>
            </div>
            {!isUploading && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Remove selected file"
                onClick={resetState}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!selectedFile || isUploading}
            onClick={handleUpload}
          >
            {isUploading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Importing...
              </>
            ) : (
              "Import document"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
