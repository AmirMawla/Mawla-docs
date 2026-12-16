import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TextSelection, type EditorState } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";

export interface FoundTableContext {
  table: ProseMirrorNode;
  tablePos: number;
  tableDepth: number;
  rowIndex: number;
  colIndex: number;
}

export function findTableContext(state: EditorState): FoundTableContext | null {
  const { $from } = state.selection;
  let tableDepth = -1;
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === "table") {
      tableDepth = d;
      break;
    }
  }
  if (tableDepth < 1) return null;

  const table = $from.node(tableDepth);
  const tablePos = $from.before(tableDepth);
  const rowIndex =
    $from.depth >= tableDepth + 1 ? $from.index(tableDepth) : 0;
  const colIndex =
    $from.depth >= tableDepth + 2 ? $from.index(tableDepth + 1) : 0;

  return {
    table,
    tablePos,
    tableDepth,
    rowIndex,
    colIndex,
  };
}

export function getTableDimensions(table: ProseMirrorNode): {
  rows: number;
  cols: number;
} {
  const rows = table.childCount;
  let cols = 0;
  if (rows > 0) {
    const firstRow = table.child(0);
    for (let i = 0; i < firstRow.childCount; i++) {
      cols += Number(firstRow.child(i).attrs.colspan ?? 1);
    }
  }
  return { rows, cols };
}

export function moveTableRow(
  editor: Editor,
  direction: "up" | "down"
): { ok: boolean; reason?: string } {
  const ctx = findTableContext(editor.state);
  if (!ctx) return { ok: false };

  const targetIndex =
    direction === "up" ? ctx.rowIndex - 1 : ctx.rowIndex + 1;
  if (targetIndex < 0 || targetIndex >= ctx.table.childCount) {
    return { ok: false };
  }

  // Prevent corrupting vertically merged cells
  for (const idx of [ctx.rowIndex, targetIndex]) {
    const row = ctx.table.child(idx);
    for (let c = 0; c < row.childCount; c++) {
      if (Number(row.child(c).attrs.rowspan ?? 1) > 1) {
        return {
          ok: false,
          reason: "Split vertically merged cells before moving rows.",
        };
      }
    }
  }

  const rows: ProseMirrorNode[] = [];
  for (let i = 0; i < ctx.table.childCount; i++) {
    rows.push(ctx.table.child(i));
  }
  const tmp = rows[ctx.rowIndex];
  rows[ctx.rowIndex] = rows[targetIndex];
  rows[targetIndex] = tmp;

  const newTable = ctx.table.type.create(ctx.table.attrs, rows);
  const tr = editor.state.tr.replaceWith(
    ctx.tablePos,
    ctx.tablePos + ctx.table.nodeSize,
    newTable
  );

  // Move selection into the swapped row
  let rowOffset = ctx.tablePos + 1;
  for (let i = 0; i < targetIndex; i++) {
    rowOffset += rows[i].nodeSize;
  }
  const targetCellPos = Math.min(rowOffset + 2, tr.doc.content.size);
  tr.setSelection(TextSelection.near(tr.doc.resolve(targetCellPos)));
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return { ok: true };
}

export function duplicateTableRow(editor: Editor): boolean {
  const ctx = findTableContext(editor.state);
  if (!ctx) return false;

  const sourceRow = ctx.table.child(ctx.rowIndex);
  const clonedRow = sourceRow.copy(sourceRow.content);
  const rows: ProseMirrorNode[] = [];
  for (let i = 0; i < ctx.table.childCount; i++) {
    rows.push(ctx.table.child(i));
    if (i === ctx.rowIndex) {
      rows.push(clonedRow);
    }
  }

  const newTable = ctx.table.type.create(ctx.table.attrs, rows);
  const tr = editor.state.tr.replaceWith(
    ctx.tablePos,
    ctx.tablePos + ctx.table.nodeSize,
    newTable
  );

  // Move selection into the newly duplicated row
  let rowOffset = ctx.tablePos + 1;
  for (let i = 0; i <= ctx.rowIndex; i++) {
    rowOffset += rows[i].nodeSize;
  }
  const targetCellPos = Math.min(rowOffset + 2, tr.doc.content.size);
  tr.setSelection(TextSelection.near(tr.doc.resolve(targetCellPos)));
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return true;
}

export function moveTableColumn(
  editor: Editor,
  direction: "left" | "right"
): { ok: boolean; reason?: string } {
  const ctx = findTableContext(editor.state);
  if (!ctx) return { ok: false };

  const targetIndex =
    direction === "left" ? ctx.colIndex - 1 : ctx.colIndex + 1;

  for (let r = 0; r < ctx.table.childCount; r++) {
    const row = ctx.table.child(r);
    if (targetIndex < 0 || targetIndex >= row.childCount) {
      return { ok: false };
    }
    for (let c = 0; c < row.childCount; c++) {
      if (Number(row.child(c).attrs.colspan ?? 1) > 1) {
        return {
          ok: false,
          reason: "Split horizontally merged cells before moving columns.",
        };
      }
    }
  }

  const nextRows: ProseMirrorNode[] = [];
  for (let r = 0; r < ctx.table.childCount; r++) {
    const row = ctx.table.child(r);
    const cells: ProseMirrorNode[] = [];
    for (let c = 0; c < row.childCount; c++) {
      cells.push(row.child(c));
    }
    const tmp = cells[ctx.colIndex];
    cells[ctx.colIndex] = cells[targetIndex];
    cells[targetIndex] = tmp;
    nextRows.push(row.type.create(row.attrs, cells));
  }

  const newTable = ctx.table.type.create(ctx.table.attrs, nextRows);
  const tr = editor.state.tr.replaceWith(
    ctx.tablePos,
    ctx.tablePos + ctx.table.nodeSize,
    newTable
  );

  // Place caret inside the moved column
  let offset = ctx.tablePos + 1;
  for (let r = 0; r < ctx.rowIndex; r++) {
    offset += nextRows[r].nodeSize;
  }
  const targetRow = nextRows[ctx.rowIndex];
  offset += 1; // into row
  for (let c = 0; c < targetIndex; c++) {
    offset += targetRow.child(c).nodeSize;
  }
  tr.setSelection(
    TextSelection.near(tr.doc.resolve(Math.min(offset + 1, tr.doc.content.size)))
  );
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return { ok: true };
}

export function moveTableBlock(
  editor: Editor,
  direction: "up" | "down"
): boolean {
  const ctx = findTableContext(editor.state);
  if (!ctx || ctx.tableDepth !== 1) return false;

  const { doc } = editor.state;
  const tableIdx = editor.state.selection.$from.index(0);
  const swapIdx = direction === "up" ? tableIdx - 1 : tableIdx + 1;
  if (swapIdx < 0 || swapIdx >= doc.childCount) return false;

  const sibling = doc.child(swapIdx);
  const children: ProseMirrorNode[] = [];
  for (let i = 0; i < doc.childCount; i++) {
    if (i === tableIdx) {
      children.push(sibling);
    } else if (i === swapIdx) {
      children.push(ctx.table);
    } else {
      children.push(doc.child(i));
    }
  }

  const tr = editor.state.tr.replaceWith(0, doc.content.size, children);
  let nextPos = 0;
  for (let i = 0; i < swapIdx; i++) {
    nextPos += children[i].nodeSize;
  }
  tr.setSelection(
    TextSelection.near(tr.doc.resolve(Math.min(nextPos + 3, tr.doc.content.size)))
  );
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return true;
}

export function distributeTableColumns(editor: Editor): boolean {
  const ctx = findTableContext(editor.state);
  if (!ctx) return false;

  const { tr } = editor.state;
  ctx.table.descendants((node, offset) => {
    if (node.type.name === "tableCell" || node.type.name === "tableHeader") {
      if (node.attrs.colwidth) {
        tr.setNodeMarkup(ctx.tablePos + 1 + offset, undefined, {
          ...node.attrs,
          colwidth: null,
        });
      }
    }
  });

  if (tr.docChanged) {
    editor.view.dispatch(tr);
  }
  editor.view.focus();
  return true;
}

export function clearCurrentCellContent(editor: Editor): boolean {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d > 0; d--) {
    const node = $from.node(d);
    if (node.type.name === "tableCell" || node.type.name === "tableHeader") {
      const cellStart = $from.start(d);
      const cellEnd = $from.end(d);
      const emptyPara = editor.state.schema.nodes.paragraph.create();
      const tr = editor.state.tr.replaceWith(cellStart, cellEnd, emptyPara);
      tr.setSelection(TextSelection.near(tr.doc.resolve(cellStart + 1)));
      editor.view.dispatch(tr);
      editor.view.focus();
      return true;
    }
  }
  return false;
}
