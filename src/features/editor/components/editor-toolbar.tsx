"use client";

import { useRef, useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  Bold,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import {
  HeadingSelect,
  type TextStyleValue,
} from "@/features/editor/components/heading-select";
import { ToolbarButton } from "@/features/editor/components/toolbar-button";
import { ApiClientError, mediaApi } from "@/lib/api-client";

interface EditorToolbarProps {
  editor: Editor | null;
  documentId: string;
  canEdit: boolean;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function EditorToolbar({
  editor,
  documentId,
  canEdit,
}: EditorToolbarProps) {
  if (!editor || !canEdit) {
    return null;
  }

  return <EditorToolbarInner editor={editor} documentId={documentId} />;
}

function EditorToolbarInner({
  editor,
  documentId,
}: {
  editor: Editor;
  documentId: string;
}) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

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

  async function handleImagePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || isUploadingImage) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Invalid file type. Only JPG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Document image exceeds maximum allowed size of 5MB.");
      return;
    }

    setIsUploadingImage(true);
    try {
      const { image } = await mediaApi.uploadDocumentImage(documentId, file);
      editor
        .chain()
        .focus()
        .setImage({ src: image.url, alt: file.name })
        .run();
      toast.success("Image inserted into document");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to upload image"
      );
    } finally {
      setIsUploadingImage(false);
    }
  }

  return (
    <div className="sticky top-16 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md">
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

        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void handleImagePicked(e)}
        />
        <ToolbarButton
          label={isUploadingImage ? "Uploading image..." : "Insert image"}
          icon={isUploadingImage ? Loader2 : ImagePlus}
          disabled={isUploadingImage}
          onClick={() => imageInputRef.current?.click()}
        />
      </div>
    </div>
  );
}
