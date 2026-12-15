"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  Columns3,
  Grid2x2Check,
  Merge,
  PaintBucket,
  Rows3,
  Split,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";

interface TableToolbarProps {
  editor: Editor | null;
  canEdit: boolean;
}

const CELL_SHADE_SWATCHES = [
  { label: "Clear shading", value: null },
  { label: "Soft Teal", value: "#ccfbf1" },
  { label: "Soft Sky", value: "#e0f2fe" },
  { label: "Soft Amber", value: "#fef3c7" },
  { label: "Soft Rose", value: "#ffe4e6" },
  { label: "Soft Slate", value: "#f1f5f9" },
] as const;

export function TableToolbar({ editor, canEdit }: TableToolbarProps) {
  const isInTable = useEditorState({
    editor,
    selector: ({ editor: e }) => Boolean(e && canEdit && e.isActive("table")),
  });

  if (!editor || !isInTable) {
    return null;
  }

  return (
    <div
      role="toolbar"
      aria-label="Table controls"
      className="no-print sticky top-[6.6rem] z-20 mx-auto mb-3 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-border/80 bg-background/95 px-2.5 py-1.5 shadow-sm backdrop-blur-md"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Add row above"
        aria-label="Add row above"
        onClick={() => editor.chain().focus().addRowBefore().run()}
      >
        <ArrowUpToLine className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Add row below"
        aria-label="Add row below"
        onClick={() => editor.chain().focus().addRowAfter().run()}
      >
        <ArrowDownToLine className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Delete row"
        aria-label="Delete row"
        onClick={() => editor.chain().focus().deleteRow().run()}
      >
        <Rows3 className="size-3.5 text-destructive" />
      </Button>

      <Separator orientation="vertical" className="mx-0.5 h-4" />

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Add column left"
        aria-label="Add column left"
        onClick={() => editor.chain().focus().addColumnBefore().run()}
      >
        <ArrowLeftToLine className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Add column right"
        aria-label="Add column right"
        onClick={() => editor.chain().focus().addColumnAfter().run()}
      >
        <ArrowRightToLine className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Delete column"
        aria-label="Delete column"
        onClick={() => editor.chain().focus().deleteColumn().run()}
      >
        <Columns3 className="size-3.5 text-destructive" />
      </Button>

      <Separator orientation="vertical" className="mx-0.5 h-4" />

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Merge selected cells"
        aria-label="Merge selected cells"
        disabled={!editor.can().mergeCells()}
        onClick={() => editor.chain().focus().mergeCells().run()}
      >
        <Merge className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Split cell"
        aria-label="Split cell"
        disabled={!editor.can().splitCell()}
        onClick={() => editor.chain().focus().splitCell().run()}
      >
        <Split className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Toggle header row"
        aria-label="Toggle header row"
        onClick={() => editor.chain().focus().toggleHeaderRow().run()}
      >
        <Grid2x2Check className="size-3.5" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Cell background color"
              aria-label="Cell background color"
            />
          }
        >
          <PaintBucket className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="w-44">
          {CELL_SHADE_SWATCHES.map((swatch) => (
            <DropdownMenuItem
              key={swatch.label}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .setCellAttribute("backgroundColor", swatch.value)
                  .run()
              }
              className="cursor-pointer gap-2 text-xs"
            >
              <span
                className="size-3.5 rounded border border-border"
                style={{
                  backgroundColor: swatch.value ?? "transparent",
                }}
              />
              {swatch.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Separator orientation="vertical" className="mx-0.5 h-4" />

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Delete table"
        aria-label="Delete table"
        onClick={() => editor.chain().focus().deleteTable().run()}
      >
        <Trash2 className="size-3.5 text-destructive" />
      </Button>
    </div>
  );
}

