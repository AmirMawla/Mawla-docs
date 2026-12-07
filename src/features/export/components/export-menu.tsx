"use client";

import { Download, FileDown, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  downloadMarkdownFile,
  sanitizeFilename,
} from "@/features/export/utils/html-to-markdown";

interface ExportMenuProps {
  title: string;
  getHtml: () => string;
}

export function triggerPdfPrintExport(title: string) {
  const previousTitle = document.title;
  const pdfTitle = sanitizeFilename(title);

  const applyTitle = () => {
    document.title = pdfTitle;
  };

  const restoreTitle = () => {
    document.title = previousTitle;
    window.removeEventListener("beforeprint", applyTitle);
    window.removeEventListener("afterprint", restoreTitle);
  };

  window.addEventListener("beforeprint", applyTitle);
  window.addEventListener("afterprint", restoreTitle);
  applyTitle();
  toast.info("Choose 'Save as PDF' in the print dialog");
  window.print();
}

export function ExportMenu({ title, getHtml }: ExportMenuProps) {
  function handleMarkdownDownload() {
    const filename = downloadMarkdownFile(getHtml(), title);
    toast.success(`Downloaded ${filename}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Export document"
            className="h-8 gap-1.5 px-2.5 text-xs"
          />
        }
      >
        <Download className="size-3.5" />
        <span className="hidden xl:inline">Export</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem
          onClick={handleMarkdownDownload}
          className="cursor-pointer gap-2"
        >
          <FileDown className="size-3.5 text-muted-foreground" />
          Download as Markdown (.md)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => triggerPdfPrintExport(title)}
          className="cursor-pointer gap-2"
        >
          <Printer className="size-3.5 text-muted-foreground" />
          Download as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
