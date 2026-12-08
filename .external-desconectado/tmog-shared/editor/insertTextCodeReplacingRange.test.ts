import { Editor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";

import { textCodeNodes } from "../../features/composer/blocks/textCodeNodes";

import { insertTextCodeReplacingRange } from "./insertTextCodeAtom";
import type { TextCodeItem } from "./textCodes";

const extensions = [StarterKit.configure({ link: false }), ...textCodeNodes];

function item(
  atom: TextCodeItem["atom"],
  attrs: Record<string, string | number>,
  kind: TextCodeItem["kind"] = "user",
): TextCodeItem {
  return {
    id: "1",
    kind,
    label: "x",
    atom,
    attrs,
    chatText: "",
  };
}

function editorWithToken(token: string) {
  const editor = new Editor({
    extensions,
    content: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: `before ${token} after` }],
        },
      ],
    },
  });
  const from = 1 + "before ".length;
  const to = from + token.length;
  return { editor, from, to };
}

function insertReplacingToken(
  token: string,
  picked: TextCodeItem,
): { editor: Editor; paragraph: unknown[] | undefined } {
  const { editor, from, to } = editorWithToken(token);
  editor.commands.setTextSelection({ from: to, to });
  insertTextCodeReplacingRange(editor, from, to, picked);
  const paragraph = editor.getJSON().content?.[0]?.content;
  return { editor, paragraph };
}

describe("insertTextCodeReplacingRange", () => {
  it("replaces the token in place (channelLink)", () => {
    const { editor, paragraph } = insertReplacingToken(
      "#gen",
      item("channelLink", { channelId: "ch-1", label: "general" }, "channel"),
    );
    expect(paragraph).toEqual([
      { type: "text", text: "before " },
      {
        type: "channelLink",
        attrs: { channelId: "ch-1", label: "general" },
      },
      { type: "text", text: "  after" },
    ]);
    editor.destroy();
  });

  it("replaces the token in place (userMention, AC1)", () => {
    const { editor, paragraph } = insertReplacingToken(
      "@ann",
      item("userMention", { userId: "u-1", label: "Ann" }, "user"),
    );
    expect(paragraph?.[1]).toMatchObject({ type: "userMention" });
    expect(paragraph?.[0]).toEqual({ type: "text", text: "before " });
    editor.destroy();
  });

  it("replaces the token in place (groupMention, AC1)", () => {
    const { editor, paragraph } = insertReplacingToken(
      "@team",
      item("groupMention", { groupId: "g-1", label: "Team" }, "group"),
    );
    expect(paragraph?.[1]).toMatchObject({ type: "groupMention" });
    editor.destroy();
  });

  it("replaces the token in place (taskLink, AC1)", () => {
    const { editor, paragraph } = insertReplacingToken(
      "!12",
      item(
        "taskLink",
        { taskId: "t-1", boardId: "b-1", number: 12, label: "Board !12" },
        "task",
      ),
    );
    expect(paragraph?.[1]).toMatchObject({ type: "taskLink" });
    editor.destroy();
  });

  it("replaces the token in place (driveNodeLink, AC1)", () => {
    const { editor, paragraph } = insertReplacingToken(
      "[[Pac",
      item(
        "driveNodeLink",
        { nodeId: "n-1", nodeType: "composition", label: "Pac-Man" },
        "node",
      ),
    );
    expect(paragraph?.[1]).toMatchObject({ type: "driveNodeLink" });
    editor.destroy();
  });

  it("requires deleteRange to replace the typed token", () => {
    const picked = item(
      "channelLink",
      { channelId: "ch-1", label: "general" },
      "channel",
    );
    const { editor, from, to } = editorWithToken("#gen");
    editor.commands.setTextSelection({ from: to, to });
    editor
      .chain()
      .focus()
      .insertContent([
        { type: "channelLink", attrs: picked.attrs },
        { type: "text", text: " " },
      ])
      .run();
    expect(editor.getText()).toContain("#gen");
    editor.destroy();

    const { editor: editor2, from: from2, to: to2 } = editorWithToken("#gen");
    editor2.commands.setTextSelection({ from: to2, to: to2 });
    insertTextCodeReplacingRange(editor2, from2, to2, picked);
    const textNodes =
      editor2
        .getJSON()
        .content?.[0]?.content?.filter(
          (node: { type?: string }) => node.type === "text",
        ) ?? [];
    expect(
      textNodes.some((node: { text?: string }) => node.text?.includes("#gen")),
    ).toBe(false);
    editor2.destroy();
  });
});
