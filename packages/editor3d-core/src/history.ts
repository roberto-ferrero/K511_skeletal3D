import type { AssetPublication } from "./assetDraft";
import type { ProjectDocument } from "./model";
import { parseProject } from "./validation";

export interface EditorCommand {
  readonly label: string;
  readonly publication?: AssetPublication;
  apply(document: ProjectDocument): ProjectDocument;
}
export interface DocumentChange {
  sequence: number;
  label: string;
  direction: "execute" | "undo" | "redo";
  publication?: AssetPublication;
}
type HistoryEntry = {
  publication?: AssetPublication;
  label: string;
  before: ProjectDocument;
  after: ProjectDocument;
};
const clone = (document: ProjectDocument): ProjectDocument =>
  JSON.parse(JSON.stringify(document));
export class DocumentStore {
  private committed: ProjectDocument;
  private change: DocumentChange | null = null;
  private changeSequence = 0;
  get lastChange(): DocumentChange | null {
    return this.change && JSON.parse(JSON.stringify(this.change));
  }
  private preview?: ProjectDocument;
  private past: HistoryEntry[] = [];
  private future: HistoryEntry[] = [];
  private listeners = new Set<() => void>();
  private gesture?: { label: string; before: ProjectDocument };
  constructor(document: ProjectDocument) {
    this.committed = parseProject(document);
  }
  get document() {
    return clone(this.preview ?? this.committed);
  }
  get authoredDocument() {
    return clone(this.committed);
  }
  get canUndo() {
    return this.past.length > 0 && !this.gesture;
  }
  get canRedo() {
    return this.future.length > 0 && !this.gesture;
  }
  get isPreviewing() {
    return Boolean(this.gesture);
  }
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  private emit() {
    for (const listener of this.listeners) listener();
  }
  private idle() {
    if (this.gesture)
      throw new Error("Finish the active editing gesture first");
  }
  private commit(
    label: string,
    before: ProjectDocument,
    after: ProjectDocument,
    publication?: AssetPublication,
  ) {
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      const effect =
        publication &&
        (JSON.parse(JSON.stringify(publication)) as AssetPublication);
      this.past.push({ label, before, after, publication: effect });
      this.change = {
        sequence: ++this.changeSequence,
        label,
        direction: "execute",
        publication: effect,
      };
      this.future = [];
      this.committed = after;
    }
  }
  execute(command: EditorCommand) {
    this.idle();
    const before = this.committed;
    const after = parseProject(command.apply(clone(before)));
    this.commit(command.label, before, after, command.publication);
    this.emit();
  }
  beginGesture(label: string) {
    this.idle();
    this.gesture = { label, before: this.committed };
    this.emit();
  }
  previewGesture(update: (baseline: ProjectDocument) => ProjectDocument) {
    if (!this.gesture) throw new Error("No editing gesture is active");
    // Always evaluate relative to the baseline, not the last preview.
    this.preview = parseProject(update(clone(this.gesture.before)));
    this.emit();
  }
  commitGesture() {
    if (!this.gesture) throw new Error("No editing gesture is active");
    const { label, before } = this.gesture;
    this.commit(label, before, this.preview ?? before);
    this.gesture = undefined;
    this.preview = undefined;
    this.emit();
  }
  cancelGesture() {
    if (!this.gesture) return;
    this.preview = undefined;
    this.gesture = undefined;
    this.emit();
  }
  undo() {
    this.idle();
    const entry = this.past.pop();
    if (!entry) return;
    this.future.push(entry);
    this.committed = entry.before;
    this.change = {
      sequence: ++this.changeSequence,
      label: entry.label,
      direction: "undo",
      publication: entry.publication,
    };
    this.emit();
  }
  redo() {
    this.idle();
    const entry = this.future.pop();
    if (!entry) return;
    this.past.push(entry);
    this.committed = entry.after;
    this.change = {
      sequence: ++this.changeSequence,
      label: entry.label,
      direction: "redo",
      publication: entry.publication,
    };
    this.emit();
  }
}
