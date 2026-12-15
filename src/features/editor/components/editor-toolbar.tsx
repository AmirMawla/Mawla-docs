"use client";

import { useRef, useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Bookmark,
  ChevronDown,
  ChevronRightSquare,
  Code,
  Code2,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  MessageSquarePlus,
  MessageSquareWarning,
  Minus,
  Paintbrush,
  Palette,
  Plus,
  Quote,
  Redo2,
  Sigma,
  SpellCheck,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table2,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  spellCheck: boolean;
  onToggleSpellCheck: () => void;
  onAddInlineComment?: () => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const TEXT_COLORS = [
  { label: "Default", value: null },
  { label: "Teal", value: "#0f766e" },
  { label: "Ocean Blue", value: "#2563eb" },
  { label: "Violet", value: "#7c3aed" },
  { label: "Amber", value: "#d97706" },
  { label: "Crimson", value: "#dc2626" },
  { label: "Slate", value: "#475569" },
] as const;

const HIGHLIGHT_COLORS = [
  { label: "None", value: null },
  { label: "Sunbeam", value: "#fef08a" },
  { label: "Mint", value: "#bbf7d0" },
  { label: "Sky", value: "#bae6fd" },
  { label: "Lavender", value: "#ddd6fe" },
  { label: "Coral", value: "#fecdd3" },
] as const;

interface CapturedFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  subscript: boolean;
  superscript: boolean;
  color: string | null;
  highlight: string | null;
}

export function EditorToolbar({
  editor,
  documentId,
  canEdit,
  spellCheck,
  onToggleSpellCheck,
  onAddInlineComment,
}: EditorToolbarProps) {
  if (!editor || !canEdit) {
    return null;
  }

  return (
    <EditorToolbarInner
      editor={editor}
      documentId={documentId}
      spellCheck={spellCheck}
      onToggleSpellCheck={onToggleSpellCheck}
      onAddInlineComment={onAddInlineComment}
    />
  );
}

function EditorToolbarInner({
  editor,
  documentId,
  spellCheck,
  onToggleSpellCheck,
  onAddInlineComment,
}: {
  editor: Editor;
  documentId: string;
  spellCheck: boolean;
  onToggleSpellCheck: () => void;
  onAddInlineComment?: () => void;
}) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [formatBrush, setFormatBrush] = useState<CapturedFormat | null>(null);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      let textStyle: TextStyleValue = "paragraph";
      if (e.isActive("heading", { level: 1 })) textStyle = "h1";
      else if (e.isActive("heading", { level: 2 })) textStyle = "h2";
      else if (e.isActive("heading", { level: 3 })) textStyle = "h3";

      let align: "left" | "center" | "right" | "justify" = "left";
      if (e.isActive({ textAlign: "center" })) align = "center";
      else if (e.isActive({ textAlign: "right" })) align = "right";
      else if (e.isActive({ textAlign: "justify" })) align = "justify";

      return {
        textStyle,
        align,
        isBold: e.isActive("bold"),
        isItalic: e.isActive("italic"),
        isUnderline: e.isActive("underline"),
        isStrike: e.isActive("strike"),
        isCode: e.isActive("code"),
        isSubscript: e.isActive("subscript"),
        isSuperscript: e.isActive("superscript"),
        isLink: e.isActive("link"),
        isBulletList: e.isActive("bulletList"),
        isOrderedList: e.isActive("orderedList"),
        isTaskList: e.isActive("taskList"),
        isBlockquote: e.isActive("blockquote"),
        isCodeBlock: e.isActive("codeBlock"),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
        textColor: (e.getAttributes("textStyle").color as string | undefined) ?? null,
        highlightColor:
          (e.getAttributes("highlight").color as string | undefined) ?? null,
      };
    },
  });

  function handleFormatPainterClick() {
    if (!formatBrush) {
      setFormatBrush({
        bold: state.isBold,
        italic: state.isItalic,
        underline: state.isUnderline,
        strike: state.isStrike,
        code: state.isCode,
        subscript: state.isSubscript,
        superscript: state.isSuperscript,
        color: state.textColor,
        highlight: state.highlightColor,
      });
      toast.info("Format copied — select text and click Format Painter again to apply");
      return;
    }

    const chain = editor.chain().focus();
    if (formatBrush.bold) chain.setBold();
    else chain.unsetBold();
    if (formatBrush.italic) chain.setItalic();
    else chain.unsetItalic();
    if (formatBrush.underline) chain.setUnderline();
    else chain.unsetUnderline();
    if (formatBrush.strike) chain.setStrike();
    else chain.unsetStrike();
    if (formatBrush.code) chain.setCode();
    else chain.unsetCode();
    if (formatBrush.subscript) chain.setSubscript();
    else chain.unsetSubscript();
    if (formatBrush.superscript) chain.setSuperscript();
    else chain.unsetSuperscript();
    if (formatBrush.color) chain.setColor(formatBrush.color);
    else chain.unsetColor();
    if (formatBrush.highlight) chain.setHighlight({ color: formatBrush.highlight });
    else chain.unsetHighlight();

    chain.run();
    setFormatBrush(null);
  }

  function handleSetLink() {
    const previousUrl = (editor.getAttributes("link").href as string | undefined) ?? "";
    const url = window.prompt("Enter URL (https://..., mailto:..., or #bm-...):", previousUrl);
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:|#)/i.test(trimmed)) {
      toast.error("Please enter a valid http(s), mailto, or bookmark link.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  }

  function handleInsertBookmark() {
    const label = window.prompt("Bookmark name:", "Key Section");
    if (!label || !label.trim()) return;
    editor.chain().focus().insertBookmark(label.trim()).run();
  }

  function handleInsertFootnote() {
    const note = window.prompt("Footnote text:", "Citation or side note");
    if (!note || !note.trim()) return;
    editor.chain().focus().insertFootnote(note.trim()).run();
  }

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

  const AlignIcon =
    state.align === "center"
      ? AlignCenter
      : state.align === "right"
        ? AlignRight
        : state.align === "justify"
          ? AlignJustify
          : AlignLeft;

  return (
    <div className="no-print sticky top-16 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div
        role="toolbar"
        aria-label="Formatting toolbar"
        className="mx-auto flex max-w-6xl items-center gap-0.5 overflow-x-auto px-3 py-1.5 sm:px-6"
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
        <ToolbarButton
          label={formatBrush ? "Apply copied format" : "Format painter (copy style)"}
          icon={Paintbrush}
          isActive={Boolean(formatBrush)}
          onClick={handleFormatPainterClick}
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
        <ToolbarButton
          label="Strikethrough"
          icon={Strikethrough}
          isActive={state.isStrike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />
        <ToolbarButton
          label="Inline code"
          icon={Code}
          isActive={state.isCode}
          onClick={() => editor.chain().focus().toggleCode().run()}
        />
        <ToolbarButton
          label="Subscript"
          icon={SubscriptIcon}
          isActive={state.isSubscript}
          onClick={() => editor.chain().focus().toggleSubscript().run()}
        />
        <ToolbarButton
          label="Superscript"
          icon={SuperscriptIcon}
          isActive={state.isSuperscript}
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
        />

        {/* Text Color Picker */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Text color"
                title="Text color"
                className="relative"
              />
            }
          >
            <Palette className="size-3.5" />
            {state.textColor && (
              <span
                className="absolute right-1 bottom-0.5 left-1 h-0.5 rounded-full"
                style={{ backgroundColor: state.textColor }}
              />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40">
            {TEXT_COLORS.map((c) => (
              <DropdownMenuItem
                key={c.label}
                onClick={() =>
                  c.value
                    ? editor.chain().focus().setColor(c.value).run()
                    : editor.chain().focus().unsetColor().run()
                }
                className="cursor-pointer gap-2 text-xs"
              >
                <span
                  className="size-3.5 rounded-full border border-border"
                  style={{ backgroundColor: c.value ?? "currentColor" }}
                />
                {c.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Highlight Color Picker */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Highlight color"
                title="Highlight color"
                className="relative"
              />
            }
          >
            <Highlighter className="size-3.5" />
            {state.highlightColor && (
              <span
                className="absolute right-1 bottom-0.5 left-1 h-0.5 rounded-full"
                style={{ backgroundColor: state.highlightColor }}
              />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40">
            {HIGHLIGHT_COLORS.map((c) => (
              <DropdownMenuItem
                key={c.label}
                onClick={() =>
                  c.value
                    ? editor.chain().focus().toggleHighlight({ color: c.value }).run()
                    : editor.chain().focus().unsetHighlight().run()
                }
                className="cursor-pointer gap-2 text-xs"
              >
                <span
                  className="size-3.5 rounded border border-border"
                  style={{ backgroundColor: c.value ?? "transparent" }}
                />
                {c.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <ToolbarButton
          label={state.isLink ? "Edit link" : "Insert link"}
          icon={state.isLink ? Link2Off : Link2}
          isActive={state.isLink}
          onClick={handleSetLink}
        />
        {state.isLink && (
          <ToolbarButton
            label="Remove link"
            icon={Unlink}
            onClick={() => editor.chain().focus().unsetLink().run()}
          />
        )}

        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />

        {/* Alignment Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Text alignment"
                title="Text alignment"
                className="w-8 gap-0.5"
              />
            }
          >
            <AlignIcon className="size-3.5" />
            <ChevronDown className="size-2.5 opacity-60" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36">
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setTextAlign("left").run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <AlignLeft className="size-3.5" />
              Align Left
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setTextAlign("center").run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <AlignCenter className="size-3.5" />
              Align Center
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setTextAlign("right").run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <AlignRight className="size-3.5" />
              Align Right
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setTextAlign("justify").run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <AlignJustify className="size-3.5" />
              Justify
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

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
          label="Checklist"
          icon={ListChecks}
          isActive={state.isTaskList}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        />
        <ToolbarButton
          label="Blockquote"
          icon={Quote}
          isActive={state.isBlockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />

        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />

        {/* Insert Power Blocks Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
              />
            }
          >
            <Plus className="size-3.5" />
            <span>Insert</span>
            <ChevronDown className="size-3 opacity-60" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                  .run()
              }
              className="cursor-pointer gap-2 text-xs"
            >
              <Table2 className="size-3.5" />
              Table (3 × 3)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <Code2 className="size-3.5" />
              Code block
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().toggleCallout("info").run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <MessageSquareWarning className="size-3.5" />
              Callout banner
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setToggleBlock().run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <ChevronRightSquare className="size-3.5" />
              Collapsible toggle
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().insertMathBlock().run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <Sigma className="size-3.5" />
              Math equation (Block)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().insertMathInline().run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <Sigma className="size-3.5 opacity-70" />
              Inline equation
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleInsertBookmark}
              className="cursor-pointer gap-2 text-xs"
            >
              <Bookmark className="size-3.5" />
              Bookmark anchor
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleInsertFootnote}
              className="cursor-pointer gap-2 text-xs"
            >
              <SuperscriptIcon className="size-3.5" />
              Footnote
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              className="cursor-pointer gap-2 text-xs"
            >
              <Minus className="size-3.5" />
              Divider line
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={isUploadingImage}
              onClick={() => imageInputRef.current?.click()}
              className="cursor-pointer gap-2 text-xs"
            >
              {isUploadingImage ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ImagePlus className="size-3.5" />
              )}
              Image upload
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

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

        <ToolbarButton
          label={spellCheck ? "Disable spellcheck" : "Enable spellcheck"}
          icon={SpellCheck}
          isActive={spellCheck}
          onClick={onToggleSpellCheck}
        />

        {onAddInlineComment && (
          <ToolbarButton
            label="Add comment on selection"
            icon={MessageSquarePlus}
            onClick={onAddInlineComment}
          />
        )}
      </div>
    </div>
  );
}
