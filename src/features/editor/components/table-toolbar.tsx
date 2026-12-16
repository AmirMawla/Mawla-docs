"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightToLine,
  ArrowUp,
  ArrowUpToLine,
  Columns3,
  CopyPlus,
  Eraser,
  Grid2x2Check,
  Merge,
  MoveVertical,
  PaintBucket,
  Rows3,
  SlidersHorizontal,
  Split,
  StretchHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ColorPickerPopover } from "@/features/editor/components/color-picker";
import {
  clearCurrentCellContent,
  distributeTableColumns,
  duplicateTableRow,
  findTableContext,
  getTableDimensions,
  moveTableBlock,
  moveTableColumn,
  moveTableRow,
} from "@/lib/tiptap/table-utils";
import { cn } from "@/lib/utils";

interface TableToolbarProps {
  editor: Editor | null;
  canEdit: boolean;
}

interface FloatingCoords {
  top: number;
  left: number;
}

function resolveActiveTableElement(editor: Editor): HTMLElement | null {
  const ctx = findTableContext(editor.state);
  if (!ctx) return null;
  try {
    const domNode = editor.view.nodeDOM(ctx.tablePos);
    if (domNode instanceof HTMLElement) {
      return domNode.matches("table")
        ? domNode
        : domNode.querySelector("table") ?? domNode;
    }
    const domAt = editor.view.domAtPos(editor.state.selection.from);
    const el =
      domAt.node instanceof HTMLElement
        ? domAt.node
        : domAt.node.parentElement;
    return el?.closest("table") ?? null;
  } catch {
    return null;
  }
}

export function TableToolbar({ editor, canEdit }: TableToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<FloatingCoords | null>(null);
  const [propsOpen, setPropsOpen] = useState(false);
  const [customWidth, setCustomWidth] = useState("100%");

  const tableState = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e || !canEdit || !e.isActive("table")) return null;
      const ctx = findTableContext(e.state);
      if (!ctx) return null;
      const dims = getTableDimensions(ctx.table);
      const attrs = ctx.table.attrs;
      const cellAttrs = e.isActive("tableHeader")
        ? e.getAttributes("tableHeader")
        : e.getAttributes("tableCell");
      return {
        rows: dims.rows,
        cols: dims.cols,
        rowIndex: ctx.rowIndex,
        colIndex: ctx.colIndex,
        canMerge: e.can().mergeCells(),
        canSplit: e.can().splitCell(),
        tableWidth:
          typeof attrs.tableWidth === "string" ? attrs.tableWidth : "100%",
        tableAlign:
          (attrs.tableAlign as "left" | "center" | "right" | undefined) ?? "left",
        borderStyle:
          (attrs.borderStyle as "all" | "horizontal" | "minimal" | undefined) ??
          "all",
        density:
          (attrs.density as "compact" | "normal" | "relaxed" | undefined) ??
          "normal",
        striped: Boolean(attrs.striped),
        cellBg:
          typeof cellAttrs.backgroundColor === "string"
            ? cellAttrs.backgroundColor
            : null,
        cellValign:
          (cellAttrs.verticalAlign as "top" | "middle" | "bottom" | undefined) ??
          "top",
      };
    },
  });

  useEffect(() => {
    if (tableState?.tableWidth) {
      setCustomWidth(tableState.tableWidth);
    }
  }, [tableState?.tableWidth]);

  const updatePosition = useCallback(() => {
    if (!editor || !tableState) {
      setCoords(null);
      return;
    }
    const tableEl = resolveActiveTableElement(editor);
    if (!tableEl) {
      setCoords(null);
      return;
    }

    const tableRect = tableEl.getBoundingClientRect();
    if (tableRect.bottom < 80 || tableRect.top > window.innerHeight - 20) {
      setCoords(null);
      return;
    }

    const toolbarWidth = toolbarRef.current?.offsetWidth ?? 540;
    const toolbarHeight = toolbarRef.current?.offsetHeight ?? 38;
    const minTop = 114;

    let top = tableRect.top - toolbarHeight - 8;
    if (top < minTop) {
      if (tableRect.bottom + 8 + toolbarHeight <= window.innerHeight - 24) {
        top = tableRect.bottom + 8;
      } else {
        top = minTop;
      }
    }

    const tableCenter = tableRect.left + tableRect.width / 2;
    const left = Math.max(
      12,
      Math.min(window.innerWidth - toolbarWidth - 12, tableCenter - toolbarWidth / 2)
    );

    setCoords({ top, left });
  }, [editor, tableState]);

  useEffect(() => {
    if (!editor || !tableState) {
      setCoords(null);
      return;
    }

    let rafId: number | null = null;
    const schedule = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePosition);
    };

    schedule();
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule, { passive: true });
    editor.on("selectionUpdate", schedule);
    editor.on("transaction", schedule);

    return () => {
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      editor.off("selectionUpdate", schedule);
      editor.off("transaction", schedule);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [editor, tableState, updatePosition]);

  if (!editor || !tableState) {
    return null;
  }

  function updateTableAttrs(attrs: Record<string, unknown>) {
    if (!editor) return;
    editor.chain().focus().updateAttributes("table", attrs).run();
  }

  function applyCustomWidth() {
    const trimmed = customWidth.trim();
    if (!/^\d{1,4}(?:%|px)$/.test(trimmed)) {
      toast.error("Enter width like 80% or 520px");
      return;
    }
    updateTableAttrs({ tableWidth: trimmed });
  }

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Table controls"
      style={
        coords
          ? { top: coords.top, left: coords.left }
          : { top: -9999, left: -9999, visibility: "hidden" }
      }
      onMouseDown={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.tagName !== "INPUT") {
          e.preventDefault();
        }
      }}
      className="no-print fixed z-40 flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-0.5 rounded-xl border border-border/85 bg-popover/95 px-2 py-1 shadow-xl backdrop-blur-md"
    >
      <span className="hidden px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline">
        {tableState.rows}×{tableState.cols}
      </span>

      <Separator orientation="vertical" className="mx-0.5 hidden h-4 sm:block" />

      {/* Row Operations */}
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
        title="Duplicate current row"
        aria-label="Duplicate current row"
        onClick={() => duplicateTableRow(editor)}
      >
        <CopyPlus className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Move row up"
        aria-label="Move row up"
        disabled={tableState.rowIndex === 0}
        onClick={() => {
          const res = moveTableRow(editor, "up");
          if (!res.ok && res.reason) toast.info(res.reason);
        }}
      >
        <ArrowUp className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Move row down"
        aria-label="Move row down"
        disabled={tableState.rowIndex >= tableState.rows - 1}
        onClick={() => {
          const res = moveTableRow(editor, "down");
          if (!res.ok && res.reason) toast.info(res.reason);
        }}
      >
        <ArrowDown className="size-3.5" />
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

      {/* Column Operations */}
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
        title="Move column left"
        aria-label="Move column left"
        disabled={tableState.colIndex === 0}
        onClick={() => {
          const res = moveTableColumn(editor, "left");
          if (!res.ok && res.reason) toast.info(res.reason);
        }}
      >
        <ArrowLeft className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Move column right"
        aria-label="Move column right"
        disabled={tableState.colIndex >= tableState.cols - 1}
        onClick={() => {
          const res = moveTableColumn(editor, "right");
          if (!res.ok && res.reason) toast.info(res.reason);
        }}
      >
        <ArrowRight className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Distribute columns evenly"
        aria-label="Distribute columns evenly"
        onClick={() => distributeTableColumns(editor)}
      >
        <StretchHorizontal className="size-3.5" />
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

      {/* Cell Operations */}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Merge selected cells"
        aria-label="Merge selected cells"
        disabled={!tableState.canMerge}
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
        disabled={!tableState.canSplit}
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
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Clear cell content"
        aria-label="Clear cell content"
        onClick={() => clearCurrentCellContent(editor)}
      >
        <Eraser className="size-3.5" />
      </Button>

      <ColorPickerPopover
        label="Cell background"
        resetLabel="Clear"
        align="center"
        value={tableState.cellBg}
        onChange={(color) =>
          editor
            .chain()
            .focus()
            .setCellAttribute("backgroundColor", color)
            .run()
        }
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title="Cell background color"
            aria-label="Cell background color"
            className="relative"
          >
            <PaintBucket className="size-3.5" />
            {tableState.cellBg && (
              <span
                className="absolute right-1 bottom-0.5 left-1 h-0.5 rounded-full"
                style={{ backgroundColor: tableState.cellBg }}
              />
            )}
          </Button>
        }
      />

      {/* Table Properties & Move Table */}
      <DropdownMenu open={propsOpen} onOpenChange={setPropsOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant={propsOpen ? "secondary" : "ghost"}
              size="xs"
              title="Table properties, sizing & position"
              aria-label="Table properties"
              className="h-6 gap-1 px-1.5 text-[11px]"
            />
          }
        >
          <SlidersHorizontal className="size-3" />
          <span className="hidden md:inline">Properties</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-72 space-y-3 p-3"
          onKeyDown={(e) => {
            if ((e.target as HTMLElement | null)?.tagName === "INPUT") {
              e.stopPropagation();
            }
          }}
        >
          <div className="flex items-center justify-between border-b border-border/70 pb-2">
            <span className="text-xs font-semibold text-foreground">
              Table Properties
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {tableState.rows} rows × {tableState.cols} cols
            </span>
          </div>

          {/* Width */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Table Width
            </p>
            <div className="flex items-center gap-1">
              {(["100%", "85%", "75%", "50%"] as const).map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="xs"
                  variant={tableState.tableWidth === preset ? "secondary" : "outline"}
                  onClick={() => updateTableAttrs({ tableWidth: preset })}
                  className="h-6 flex-1 px-1.5 text-[10px]"
                >
                  {preset}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <Input
                value={customWidth}
                onChange={(e) => setCustomWidth(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCustomWidth();
                  }
                }}
                placeholder="e.g. 90% or 520px"
                aria-label="Custom table width"
                className="h-7 flex-1 font-mono text-[11px]"
              />
              <Button
                type="button"
                size="xs"
                onClick={applyCustomWidth}
                className="h-7 px-2 text-[11px]"
              >
                Set
              </Button>
            </div>
          </div>

          {/* Table Alignment & Cell Vertical Alignment */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Table Align
              </p>
              <div className="flex gap-1">
                {(
                  [
                    { val: "left", Icon: AlignLeft },
                    { val: "center", Icon: AlignCenter },
                    { val: "right", Icon: AlignRight },
                  ] as const
                ).map(({ val, Icon }) => (
                  <Button
                    key={val}
                    type="button"
                    size="icon-xs"
                    variant={tableState.tableAlign === val ? "secondary" : "outline"}
                    aria-label={`Align table ${val}`}
                    onClick={() => updateTableAttrs({ tableAlign: val })}
                    className="h-6 flex-1"
                  >
                    <Icon className="size-3" />
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Cell V-Align
              </p>
              <div className="flex gap-1">
                {(
                  [
                    { val: "top", Icon: AlignVerticalJustifyStart },
                    { val: "middle", Icon: AlignVerticalJustifyCenter },
                    { val: "bottom", Icon: AlignVerticalJustifyEnd },
                  ] as const
                ).map(({ val, Icon }) => (
                  <Button
                    key={val}
                    type="button"
                    size="icon-xs"
                    variant={tableState.cellValign === val ? "secondary" : "outline"}
                    aria-label={`Vertical align ${val}`}
                    onClick={() =>
                      editor
                        .chain()
                        .focus()
                        .setCellAttribute("verticalAlign", val)
                        .run()
                    }
                    className="h-6 flex-1"
                  >
                    <Icon className="size-3" />
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Borders & Density */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Borders
              </p>
              <div className="flex flex-col gap-1">
                {(
                  [
                    { val: "all", label: "All grid" },
                    { val: "horizontal", label: "Horizontal" },
                    { val: "minimal", label: "Minimal" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => updateTableAttrs({ borderStyle: item.val })}
                    className={cn(
                      "rounded border px-2 py-1 text-left text-[11px] transition-colors",
                      tableState.borderStyle === item.val
                        ? "border-primary/50 bg-accent font-medium text-foreground"
                        : "border-border/70 text-muted-foreground hover:bg-muted/50"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Cell Padding
              </p>
              <div className="flex flex-col gap-1">
                {(
                  [
                    { val: "compact", label: "Compact" },
                    { val: "normal", label: "Normal" },
                    { val: "relaxed", label: "Relaxed" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => updateTableAttrs({ density: item.val })}
                    className={cn(
                      "rounded border px-2 py-1 text-left text-[11px] transition-colors",
                      tableState.density === item.val
                        ? "border-primary/50 bg-accent font-medium text-foreground"
                        : "border-border/70 text-muted-foreground hover:bg-muted/50"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-2">
            <Button
              type="button"
              size="xs"
              variant={tableState.striped ? "secondary" : "outline"}
              onClick={() => updateTableAttrs({ striped: !tableState.striped })}
              className="h-6 text-[10px]"
            >
              Striped rows
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => editor.chain().focus().toggleHeaderColumn().run()}
              className="h-6 text-[10px]"
            >
              Toggle header col
            </Button>
          </div>

          {/* Move Entire Table */}
          <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <MoveVertical className="size-3" />
              Move table
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => moveTableBlock(editor, "up")}
                className="h-6 gap-1 px-2 text-[10px]"
              >
                <ArrowUp className="size-3" />
                Up
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => moveTableBlock(editor, "down")}
                className="h-6 gap-1 px-2 text-[10px]"
              >
                <ArrowDown className="size-3" />
                Down
              </Button>
            </div>
          </div>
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
