"use client";

import type { Editor } from "@tiptap/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type TextStyleValue = "paragraph" | "h1" | "h2" | "h3";

const STYLE_LABELS: Record<TextStyleValue, string> = {
  paragraph: "Paragraph",
  h1: "Heading 1",
  h2: "Heading 2",
  h3: "Heading 3",
};

interface HeadingSelectProps {
  editor: Editor;
  value: TextStyleValue;
  disabled?: boolean;
}

export function HeadingSelect({
  editor,
  value,
  disabled = false,
}: HeadingSelectProps) {
  function handleValueChange(nextValue: string | null) {
    if (!nextValue) return;
    const style = nextValue as TextStyleValue;

    switch (style) {
      case "h1":
        editor.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case "h2":
        editor.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case "h3":
        editor.chain().focus().toggleHeading({ level: 3 }).run();
        break;
      case "paragraph":
      default:
        editor.chain().focus().setParagraph().run();
        break;
    }
  }

  return (
    <Select value={value} onValueChange={handleValueChange} disabled={disabled}>
      <SelectTrigger
        size="sm"
        aria-label="Text style"
        onMouseDown={(e) => e.preventDefault()}
        className="h-7 w-28 shrink-0 border-transparent bg-transparent px-2 text-xs font-medium hover:bg-muted/70"
      >
        <SelectValue>{STYLE_LABELS[value]}</SelectValue>
      </SelectTrigger>
      <SelectContent align="start">
        <SelectItem value="paragraph">Paragraph</SelectItem>
        <SelectItem value="h1" className="text-base font-bold">
          Heading 1
        </SelectItem>
        <SelectItem value="h2" className="text-sm font-semibold">
          Heading 2
        </SelectItem>
        <SelectItem value="h3" className="text-xs font-semibold">
          Heading 3
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
