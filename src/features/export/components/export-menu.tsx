"use client";

import { Download, FileDown, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadMarkdownFile } from "@/features/export/utils/html-to-markdown";
import { downloadPdfFile } from "@/features/export/utils/html-to-pdf";

interface ExportMenuProps {
  title: string;
  getHtml: () => string;
}

export function triggerPdfDownload(title: string, html: string) {
  try {
    const filename = downloadPdfFile(html, title);
    toast.success(`Downloaded ${filename}`);
  } catch (err) {
    console.error("[ExportMenu] PDF generation failed:", err);
    toast.error("Failed to generate PDF file");
  }
}

export function ExportMenu({ title, getHtml }: ExportMenuProps) {
  function handleMarkdownDownload() {
    const filename = downloadMarkdownFile(getHtml(), title);
    toast.success(`Downloaded ${filename}`);
  }

  function handlePdfDownload() {
    triggerPdfDownload(title, getHtml());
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
          onClick={handlePdfDownload}
          className="cursor-pointer gap-2"
        >
          <FileText className="size-3.5 text-muted-foreground" />
          Download as PDF (.pdf)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
