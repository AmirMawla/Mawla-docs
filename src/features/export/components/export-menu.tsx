"use client";

import { useState } from "react";
import { Code2, Download, FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadDocxFile } from "@/features/export/utils/html-to-docx";
import { downloadHtmlFile } from "@/features/export/utils/html-to-html";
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

export async function triggerDocxDownload(title: string, html: string) {
  try {
    const filename = await downloadDocxFile(html, title);
    toast.success(`Downloaded ${filename}`);
  } catch (err) {
    console.error("[ExportMenu] DOCX generation failed:", err);
    toast.error("Failed to generate Word (.docx) file");
  }
}

export function triggerHtmlDownload(title: string, html: string) {
  try {
    const filename = downloadHtmlFile(html, title);
    toast.success(`Downloaded ${filename}`);
  } catch (err) {
    console.error("[ExportMenu] HTML export failed:", err);
    toast.error("Failed to export HTML file");
  }
}

export function ExportMenu({ title, getHtml }: ExportMenuProps) {
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  function handleMarkdownDownload() {
    const filename = downloadMarkdownFile(getHtml(), title);
    toast.success(`Downloaded ${filename}`);
  }

  function handlePdfDownload() {
    triggerPdfDownload(title, getHtml());
  }

  async function handleDocxDownload() {
    if (isExportingDocx) return;
    setIsExportingDocx(true);
    await triggerDocxDownload(title, getHtml());
    setIsExportingDocx(false);
  }

  function handleHtmlDownload() {
    triggerHtmlDownload(title, getHtml());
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
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem
          disabled={isExportingDocx}
          onClick={() => void handleDocxDownload()}
          className="cursor-pointer gap-2"
        >
          <FileSpreadsheet className="size-3.5 text-muted-foreground" />
          Download as Word (.docx)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handlePdfDownload}
          className="cursor-pointer gap-2"
        >
          <FileText className="size-3.5 text-muted-foreground" />
          Download as PDF (.pdf)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleMarkdownDownload}
          className="cursor-pointer gap-2"
        >
          <FileDown className="size-3.5 text-muted-foreground" />
          Download as Markdown (.md)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleHtmlDownload}
          className="cursor-pointer gap-2"
        >
          <Code2 className="size-3.5 text-muted-foreground" />
          Download as HTML (.html)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
