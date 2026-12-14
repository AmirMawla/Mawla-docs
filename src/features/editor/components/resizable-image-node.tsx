"use client";

import { useEffect, useRef, useState } from "react";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  ExternalLink,
  Pencil,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ImageAlign = "left" | "center" | "right";

const WIDTH_PRESETS = ["25%", "50%", "75%", "100%"] as const;

function normalizeWidth(raw: unknown): string {
  if (typeof raw === "string" && /^\d{1,4}(?:%|px)$/.test(raw.trim())) {
    return raw.trim();
  }
  return "100%";
}

function normalizeAlign(raw: unknown): ImageAlign {
  if (raw === "left" || raw === "center" || raw === "right") {
    return raw;
  }
  return "center";
}

export function ResizableImageNode({
  node,
  selected,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const src = String(node.attrs.src ?? "");
  const alt = typeof node.attrs.alt === "string" ? node.attrs.alt : "";
  const title = typeof node.attrs.title === "string" ? node.attrs.title : "";
  const width = normalizeWidth(node.attrs.width);
  const align = normalizeAlign(node.attrs.align);

  const canEdit = editor.isEditable;
  const showControls = canEdit && selected;

  const [isResizing, setIsResizing] = useState(false);
  const [liveWidth, setLiveWidth] = useState<string | null>(null);
  const [isEditingAlt, setIsEditingAlt] = useState(false);
  const [altDraft, setAltDraft] = useState(alt);

  useEffect(() => {
    setAltDraft(alt);
  }, [alt]);

  useEffect(() => {
    if (!selected) {
      setIsEditingAlt(false);
    }
  }, [selected]);

  function startResize(
    side: "left" | "right",
    event: React.PointerEvent<HTMLButtonElement>
  ) {
    if (!canEdit) return;
    event.preventDefault();
    event.stopPropagation();

    const editorEl = containerRef.current?.closest(".mawlio-editor");
    const editorWidth = editorEl?.clientWidth || 624;
    const currentPx = frameRef.current?.getBoundingClientRect().width || editorWidth;
    const startX = event.clientX;
    const dir = side === "right" ? 1 : -1;

    setIsResizing(true);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const delta = (moveEvent.clientX - startX) * dir;
      const nextPx = Math.max(120, Math.min(editorWidth, currentPx + delta));
      const nextPercent = Math.max(
        20,
        Math.min(100, Math.round((nextPx / editorWidth) * 100))
      );
      setLiveWidth(`${nextPercent}%`);
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);

      const delta = (upEvent.clientX - startX) * dir;
      const nextPx = Math.max(120, Math.min(editorWidth, currentPx + delta));
      const nextPercent = Math.max(
        20,
        Math.min(100, Math.round((nextPx / editorWidth) * 100))
      );

      setIsResizing(false);
      setLiveWidth(null);
      updateAttributes({ width: `${nextPercent}%` });
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  }

  function saveAltText(e: React.FormEvent) {
    e.preventDefault();
    updateAttributes({ alt: altDraft.trim() });
    setIsEditingAlt(false);
  }

  const activeWidth = liveWidth ?? width;

  return (
    <NodeViewWrapper
      ref={containerRef}
      data-align={align}
      className={cn(
        "mawlio-image-wrapper relative my-4 flex w-full select-none",
        align === "left" && "justify-start",
        align === "center" && "justify-center",
        align === "right" && "justify-end"
      )}
    >
      <div
        ref={frameRef}
        style={{ width: activeWidth }}
        className={cn(
          "group/img relative max-w-full rounded-lg transition-shadow duration-150",
          showControls &&
            "ring-2 ring-primary ring-offset-2 ring-offset-[var(--doc-paper)]",
          isResizing && "ring-primary/90"
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          title={title || alt || undefined}
          data-width={activeWidth}
          data-align={align}
          draggable={false}
          className="mawlio-doc-image !m-0 w-full rounded-lg border border-border object-contain"
        />

        {title && (
          <p className="mt-1.5 text-center text-xs text-muted-foreground">
            {title}
          </p>
        )}

        {showControls && (
          <>
            {/* Interactive Left & Right Drag Resize Handles */}
            <button
              type="button"
              aria-label="Resize image from left edge"
              onPointerDown={(e) => startResize("left", e)}
              className="absolute top-1/2 -left-2 z-20 flex h-8 w-3.5 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-primary bg-background shadow-sm transition-transform hover:scale-110"
            >
              <span className="h-3.5 w-0.5 rounded-full bg-primary" />
            </button>

            <button
              type="button"
              aria-label="Resize image from right edge"
              onPointerDown={(e) => startResize("right", e)}
              className="absolute top-1/2 -right-2 z-20 flex h-8 w-3.5 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-primary bg-background shadow-sm transition-transform hover:scale-110"
            >
              <span className="h-3.5 w-0.5 rounded-full bg-primary" />
            </button>

            {/* Google Docs style floating image control bar */}
            <div
              contentEditable={false}
              onMouseDown={(e) => e.stopPropagation()}
              className="no-print absolute -bottom-11 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-border bg-popover/95 px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-lg backdrop-blur-md"
            >
              <div
                role="group"
                aria-label="Image alignment"
                className="flex items-center gap-0.5"
              >
                <button
                  type="button"
                  aria-label="Align left"
                  aria-pressed={align === "left"}
                  onClick={() => updateAttributes({ align: "left" })}
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded-md transition-colors hover:bg-muted",
                    align === "left" && "bg-primary/15 text-primary"
                  )}
                >
                  <AlignLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Align center"
                  aria-pressed={align === "center"}
                  onClick={() => updateAttributes({ align: "center" })}
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded-md transition-colors hover:bg-muted",
                    align === "center" && "bg-primary/15 text-primary"
                  )}
                >
                  <AlignCenter className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Align right"
                  aria-pressed={align === "right"}
                  onClick={() => updateAttributes({ align: "right" })}
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded-md transition-colors hover:bg-muted",
                    align === "right" && "bg-primary/15 text-primary"
                  )}
                >
                  <AlignRight className="size-3.5" />
                </button>
              </div>

              <span className="mx-0.5 h-4 w-px bg-border" />

              <div
                role="group"
                aria-label="Image width presets"
                className="flex items-center gap-0.5"
              >
                {WIDTH_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={activeWidth === preset}
                    onClick={() => updateAttributes({ width: preset })}
                    className={cn(
                      "rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors hover:bg-muted",
                      activeWidth === preset && "bg-primary/15 text-primary"
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <span className="mx-0.5 h-4 w-px bg-border" />

              <button
                type="button"
                aria-label="Edit image alt text"
                title="Edit alt text"
                onClick={() => setIsEditingAlt((v) => !v)}
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-md transition-colors hover:bg-muted",
                  isEditingAlt && "bg-primary/15 text-primary"
                )}
              >
                <Pencil className="size-3.5" />
              </button>

              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open original image"
                title="Open original image"
                className="inline-flex size-7 items-center justify-center rounded-md transition-colors hover:bg-muted"
              >
                <ExternalLink className="size-3.5" />
              </a>

              <button
                type="button"
                aria-label="Remove image"
                title="Remove image"
                onClick={deleteNode}
                className="inline-flex size-7 items-center justify-center rounded-md text-destructive transition-colors hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>

            {isEditingAlt && (
              <form
                contentEditable={false}
                onMouseDown={(e) => e.stopPropagation()}
                onSubmit={saveAltText}
                className="no-print absolute -bottom-22 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-border bg-popover px-2.5 py-1.5 shadow-lg"
              >
                <input
                  type="text"
                  value={altDraft}
                  onChange={(e) => setAltDraft(e.target.value)}
                  placeholder="Describe this image (alt text)..."
                  aria-label="Image alt text"
                  className="h-7 w-52 rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  aria-label="Save alt text"
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground hover:opacity-95"
                >
                  <Check className="size-3" />
                  Save
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </NodeViewWrapper>
  );
}
