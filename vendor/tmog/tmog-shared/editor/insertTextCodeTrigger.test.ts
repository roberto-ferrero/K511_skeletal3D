import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";

import { insertTextCodeTrigger } from "./insertTextCodeTrigger";

describe("insertTextCodeTrigger", () => {
  it("inserts @ at an empty paragraph", () => {
    const editor = new Editor({
      extensions: [StarterKit.configure({ heading: false })],
      content: { type: "doc", content: [{ type: "paragraph" }] },
    });
    insertTextCodeTrigger(editor, "@");
    expect(editor.getText()).toBe("@");
    editor.destroy();
  });

  it("prefixes a space before # when attached to a word", () => {
    const editor = new Editor({
      extensions: [StarterKit.configure({ heading: false })],
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "hello" }],
          },
        ],
      },
    });
    editor.commands.focus("end");
    insertTextCodeTrigger(editor, "#");
    expect(editor.getText()).toBe("hello #");
    editor.destroy();
  });
});
