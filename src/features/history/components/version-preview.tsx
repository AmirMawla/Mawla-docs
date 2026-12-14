"use client";

import { useEffect, useMemo } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import "@/styles/editor.css";
import { createEditorExtensions } from "@/lib/tiptap/extensions";

interface VersionPreviewProps {
  title: string;
  content: string;
}

export function VersionPreview({ title, content }: VersionPreviewProps) {
  const extensions = useMemo(() => createEditorExtensions(""), []);

  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions,
    content,
    editorProps: {
      attributes: {
        class: "mawlio-editor",
        "aria-label": "Version content preview",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(content, { emitUpdate: false });
  }, [editor, content]);

  return (
    <div className="mx-auto min-h-[480px] w-full max-w-[816px] space-y-4 rounded-lg border border-[var(--doc-paper-border)] bg-[var(--doc-paper)] p-6 shadow-xs sm:p-10">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h3>
        <span className="shrink-0 rounded border border-border/70 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
          Letter · 8.5&quot; × 11&quot;
        </span>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
