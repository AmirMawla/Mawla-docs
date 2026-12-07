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
        class: "ajaia-editor",
        "aria-label": "Version content preview",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(content, { emitUpdate: false });
  }, [editor, content]);

  return (
    <div className="space-y-4 rounded-xl border border-border/80 bg-card p-5">
      <h3 className="border-b border-border/60 pb-3 text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h3>
      <EditorContent editor={editor} />
    </div>
  );
}
