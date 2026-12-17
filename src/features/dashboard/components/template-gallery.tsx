"use client";

import { FilePlus2, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DOCUMENT_TEMPLATES,
  type DocumentTemplate,
} from "@/features/dashboard/templates/document-templates";
import { cn } from "@/lib/utils";

interface TemplateGalleryProps {
  creatingTemplateId: string | null;
  onSelectTemplate: (template: DocumentTemplate) => void;
}

export function TemplateGallery({
  creatingTemplateId,
  onSelectTemplate,
}: TemplateGalleryProps) {
  return (
    <section
      aria-label="Template gallery"
      className="mb-6 rounded-2xl border border-border/75 bg-card/65 p-4 shadow-2xs"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h2 className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Start from a template
          </h2>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {DOCUMENT_TEMPLATES.length} ready-to-edit formats
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {DOCUMENT_TEMPLATES.map((tpl) => {
          const isBusy = creatingTemplateId === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              disabled={creatingTemplateId !== null}
              onClick={() => onSelectTemplate(tpl)}
              className={cn(
                "group flex flex-col justify-between rounded-xl border bg-gradient-to-br p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-60",
                tpl.accent
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <Badge
                    variant="secondary"
                    className="h-4.5 px-1.5 text-[10px] font-medium"
                  >
                    {tpl.category}
                  </Badge>
                  {isBusy ? (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <FilePlus2 className="size-3.5 text-muted-foreground transition-colors group-hover:text-primary" />
                  )}
                </div>
                <p className="mt-2 line-clamp-1 text-xs font-semibold text-foreground">
                  {tpl.name}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                  {tpl.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
