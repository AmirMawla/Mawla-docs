"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import {
  HeadingSelect,
  type TextStyleValue,
} from "@/features/editor/components/heading-select";
import { ToolbarButton } from "@/features/editor/components/toolbar-button";

interface EditorToolbarProps {
  editor: Editor | null;
  canEdit: boolean;
}

export function EditorToolbar({ editor, canEdit }: EditorToolbarProps) {
  if (!editor || !canEdit) {
    return null;
  }

  return <EditorToolbarInner editor={editor} />;
}

function EditorToolbarInner({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      let textStyle: TextStyleValue = "paragraph";
      if (e.isActive("heading", { level: 1 })) textStyle = "h1";
      else if (e.isActive("heading", { level: 2 })) textStyle = "h2";
      else if (e.isActive("heading", { level: 3 })) textStyle = "h3";

      return {
        textStyle,
        isBold: e.isActive("bold"),
        isItalic: e.isActive("italic"),
        isUnderline: e.isActive("underline"),
        isBulletList: e.isActive("bulletList"),
        isOrderedList: e.isActive("orderedList"),
        isBlockquote: e.isActive("blockquote"),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  });

  return (
    <div className="sticky top-14 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div
        role="toolbar"
        aria-label="Formatting toolbar"
        className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6"
      >
        <ToolbarButton
          label="Undo"
          shortcut="⌘Z"
          icon={Undo2}
          disabled={!state.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        />
        <ToolbarButton
          label="Redo"
          shortcut="⌘⇧Z"
          icon={Redo2}
          disabled={!state.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        />

        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />

        <HeadingSelect editor={editor} value={state.textStyle} />

        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />

        <ToolbarButton
          label="Bold"
          shortcut="⌘B"
          icon={Bold}
          isActive={state.isBold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          label="Italic"
          shortcut="⌘I"
          icon={Italic}
          isActive={state.isItalic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          label="Underline"
          shortcut="⌘U"
          icon={Underline}
          isActive={state.isUnderline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />

        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />

        <ToolbarButton
          label="Bullet list"
          icon={List}
          isActive={state.isBulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          label="Numbered list"
          icon={ListOrdered}
          isActive={state.isOrderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          label="Blockquote"
          icon={Quote}
          isActive={state.isBlockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />

        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />

        <ToolbarButton
          label="Horizontal rule"
          icon={Minus}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        />
      </div>
    </div>
  );
}
