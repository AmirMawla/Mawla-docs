"use client";

import { useEffect, useMemo, useRef } from "react";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import "@/styles/editor.css";
import { createEditorExtensions } from "@/lib/tiptap/extensions";

interface RichTextEditorProps {
  documentId: string;
  title: string;
  initialContent: string;
  contentSyncKey: number;
  canEdit: boolean;
  onContentChange: (html: string) => void;
  onContentSynced: (html: string) => void;
  onManualSave: () => void;
  onEditorReady: (editor: Editor | null) => void;
}

export function RichTextEditor({
  documentId,
  title,
  initialContent,
  contentSyncKey,
  canEdit,
  onContentChange,
  onContentSynced,
  onManualSave,
  onEditorReady,
}: RichTextEditorProps) {
  const extensions = useMemo(() => createEditorExtensions(), []);

  const canEditRef = useRef(canEdit);
  const onContentChangeRef = useRef(onContentChange);
  const onContentSyncedRef = useRef(onContentSynced);
  const onManualSaveRef = useRef(onManualSave);
  canEditRef.current = canEdit;
  onContentChangeRef.current = onContentChange;
  onContentSyncedRef.current = onContentSynced;
  onManualSaveRef.current = onManualSave;

  const isProgrammaticSyncRef = useRef(false);
  const lastAppliedKeyRef = useRef<string>("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: initialContent,
    editable: canEdit,
    editorProps: {
      attributes: {
        class: "ajaia-editor min-h-[58vh]",
        "aria-label": "Document content editor",
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          if (canEditRef.current) {
            onManualSaveRef.current();
          }
          return true;
        }
        return false;
      },
    },
    onCreate: ({ editor: created }) => {
      lastAppliedKeyRef.current = `${documentId}:${contentSyncKey}`;
      onContentSyncedRef.current(created.getHTML());
    },
    onUpdate: ({ editor: updated }) => {
      if (isProgrammaticSyncRef.current) return;
      onContentChangeRef.current(updated.getHTML());
    },
  });

  useEffect(() => {
    onEditorReady(editor);
    return () => onEditorReady(null);
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (!editor) return;
    if (editor.isEditable !== canEdit) {
      editor.setEditable(canEdit);
    }
  }, [editor, canEdit]);

  useEffect(() => {
    if (!editor) return;
    const syncToken = `${documentId}:${contentSyncKey}`;
    if (lastAppliedKeyRef.current === syncToken) return;

    lastAppliedKeyRef.current = syncToken;
    isProgrammaticSyncRef.current = true;
    editor.commands.setContent(initialContent, { emitUpdate: false });
    isProgrammaticSyncRef.current = false;
    onContentSyncedRef.current(editor.getHTML());
  }, [editor, documentId, contentSyncKey, initialContent]);

  return (
    <div
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          if (canEdit) {
            onManualSave();
          }
        }
      }}
      className="print-document-container mx-auto w-full max-w-[760px] rounded-xl border border-border/80 bg-card px-5 py-8 shadow-2xs transition-colors duration-150 sm:px-10 sm:py-11"
    >
      <h1 className="print-document-title hidden">{title}</h1>
      <EditorContent editor={editor} />
    </div>
  );
}
