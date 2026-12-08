import type { Editor } from "@tiptap/react";

import type { TextCodeItem } from "./textCodes";

const atomContent = (item: TextCodeItem) => [
  { type: item.atom, attrs: item.attrs },
  { type: "text", text: " " },
];

export function insertTextCodeAtom(editor: Editor, item: TextCodeItem) {
  editor.chain().focus().insertContent(atomContent(item)).run();
}

export function insertTextCodeReplacingRange(
  editor: Editor,
  from: number,
  to: number,
  item: TextCodeItem,
) {
  editor
    .chain()
    .focus()
    .deleteRange({ from, to })
    .insertContent(atomContent(item))
    .run();
}
