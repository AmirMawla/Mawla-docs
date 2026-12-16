// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/react";
import { TableRow } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import {
  ConfiguredTable,
  ShadedTableCell,
  ShadedTableHeader,
} from "@/lib/tiptap/extensions";
import {
  clearCurrentCellContent,
  duplicateTableRow,
  findTableContext,
  getTableDimensions,
  moveTableBlock,
  moveTableColumn,
  moveTableRow,
} from "@/lib/tiptap/table-utils";

function createTestTableEditor(content: string) {
  return new Editor({
    extensions: [
      StarterKit,
      ConfiguredTable.configure({ resizable: true }),
      TableRow,
      ShadedTableHeader,
      ShadedTableCell,
    ],
    content,
  });
}

describe("table-utils", () => {
  it("reports table dimensions, moves rows and columns, duplicates rows, clears cells, and moves tables", () => {
    const editor = createTestTableEditor(
      "<p>Intro paragraph</p><table><tbody><tr><th>A1</th><th>B1</th></tr><tr><td>A2</td><td>B2</td></tr></tbody></table><p>Outro paragraph</p>"
    );

    // Focus inside cell "A2" (row 1, col 0)
    const docText = editor.state.doc.textBetween(0, editor.state.doc.content.size, "|");
    expect(docText).toContain("A2");

    // Find pos of "A2"
    let a2Pos = -1;
    editor.state.doc.descendants((node, pos) => {
      if (node.isText && node.text === "A2") {
        a2Pos = pos + 1;
      }
    });
    expect(a2Pos).toBeGreaterThan(0);
    editor.commands.setTextSelection(a2Pos);

    const ctx = findTableContext(editor.state);
    expect(ctx).not.toBeNull();
    expect(getTableDimensions(ctx!.table)).toEqual({ rows: 2, cols: 2 });
    expect(ctx!.rowIndex).toBe(1);
    expect(ctx!.colIndex).toBe(0);

    // Duplicate row 1 -> 3 rows total
    expect(duplicateTableRow(editor)).toBe(true);
    const afterDup = findTableContext(editor.state);
    expect(getTableDimensions(afterDup!.table)).toEqual({ rows: 3, cols: 2 });

    // Move row up
    const rowMove = moveTableRow(editor, "up");
    expect(rowMove.ok).toBe(true);

    // Move column right
    const colMove = moveTableColumn(editor, "right");
    expect(colMove.ok).toBe(true);

    // Clear current cell content
    expect(clearCurrentCellContent(editor)).toBe(true);

    // Move table block up before Intro paragraph
    expect(moveTableBlock(editor, "up")).toBe(true);
    expect(editor.state.doc.child(0).type.name).toBe("table");

    // Move table block back down
    expect(moveTableBlock(editor, "down")).toBe(true);
    expect(editor.state.doc.child(0).type.name).toBe("paragraph");

    editor.destroy();
  });
});
