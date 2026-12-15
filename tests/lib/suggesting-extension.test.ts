// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import {
  collectSuggestions,
  SuggestingExtension,
} from "@/lib/tiptap/suggestion-extension";

describe("SuggestingExtension", () => {
  it("tracks insertions/deletions and cleanly accepts or rejects individual and all suggestions", () => {
    const editor = new Editor({
      extensions: [StarterKit, SuggestingExtension],
      content: "<p>Hello world</p>",
    });

    editor.commands.setSuggestingUser({ id: "u1", name: "Amir" });
    editor.commands.setEditorMode("suggesting");

    // Apply ins & del suggestion marks cleanly via commands + PM transaction
    const markType = editor.state.schema.marks.suggestion;
    const tr = editor.state.tr;
    tr.addMark(
      1,
      6,
      markType.create({
        suggestionId: "sug_del_1",
        type: "del",
        authorId: "u1",
        authorName: "Amir",
      })
    );
    tr.insertText("Hi", 6);
    tr.addMark(
      6,
      8,
      markType.create({
        suggestionId: "sug_ins_1",
        type: "ins",
        authorId: "u1",
        authorName: "Amir",
      })
    );
    editor.view.dispatch(tr);

    const items = collectSuggestions(editor.state.doc);
    expect(items).toHaveLength(2);
    expect(items.find((i) => i.id === "sug_del_1")?.type).toBe("del");
    expect(items.find((i) => i.id === "sug_ins_1")?.text).toBe("Hi");

    // Accept deletion removes "Hello"
    editor.commands.acceptSuggestion("sug_del_1");
    // Accept insertion removes mark & keeps "Hi"
    editor.commands.acceptSuggestion("sug_ins_1");

    expect(editor.getText().trim()).toBe("Hi world");
    expect(collectSuggestions(editor.state.doc)).toHaveLength(0);

    // Rejecting insertion deletes inserted text
    const tr2 = editor.state.tr;
    tr2.insertText("!", 9);
    tr2.addMark(
      9,
      10,
      markType.create({
        suggestionId: "sug_ins_2",
        type: "ins",
        authorId: "u1",
        authorName: "Amir",
      })
    );
    editor.view.dispatch(tr2);
    expect(collectSuggestions(editor.state.doc)).toHaveLength(1);
    editor.commands.rejectAllSuggestions();
    expect(editor.getText().trim()).toBe("Hi world");

    editor.destroy();
  });
});

