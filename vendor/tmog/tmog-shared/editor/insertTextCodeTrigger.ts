import type { Editor } from "@tiptap/react";

import type { TextCodeTrigger } from "./textCodes";

const TRIGGER_TEXT: Record<TextCodeTrigger, string> = {
  "@": "@",
  "#": "#",
  "!": "!",
  "[[": "[[",
};

function leadingSpaceBeforeTrigger(editor: Editor): string {
  const { from, empty } = editor.state.selection;
  if (!empty) return " ";
  const $from = editor.state.doc.resolve(from);
  if (!$from.parent.isTextblock) return "";
  const before = $from.parent.textBetween(0, $from.parentOffset, "\n", "\n");
  if (before.length === 0) return "";
  const last = before[before.length - 1];
  return /\s/.test(last) ? "" : " ";
}

export function insertTextCodeTrigger(
  editor: Editor,
  trigger: TextCodeTrigger,
) {
  const text = `${leadingSpaceBeforeTrigger(editor)}${TRIGGER_TEXT[trigger]}`;
  editor.chain().focus().insertContent(text).run();
}
