import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";

// Tiptap v3 StarterKit already includes Underline and Link;
// do not register @tiptap/extension-underline separately to avoid duplicate-extension warnings.
export function createEditorExtensions(placeholder = "Start writing...") {
  return [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
    }),
    Placeholder.configure({
      placeholder,
    }),
  ];
}
