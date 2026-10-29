import { DocumentStore, type EditorCommand } from "./history";
import { transformSchema, type ProjectDocument, type Transform } from "./model";

function instance(document: ProjectDocument, id: string) {
  const found = document.instances.find((item) => item.id === id);
  if (!found) throw new Error("Missing scene instance: " + id);
  return found;
}
export function setInstanceVisibility(
  id: string,
  visible: boolean,
): EditorCommand {
  return {
    label: "Set instance visibility",
    apply(document) {
      instance(document, id).visible = visible;
      return document;
    },
  };
}
/** Owns one manipulation. Playback and renderer objects never enter the history. */
export class InstanceTransformGesture {
  private instanceId: string | null = null;
  constructor(private readonly store: DocumentStore) {}
  get active() {
    return this.instanceId !== null && this.store.isPreviewing;
  }
  begin(id: string, label = "Transform instance") {
    instance(this.store.authoredDocument, id);
    this.store.beginGesture(label);
    this.instanceId = id;
  }
  preview(transform: Transform) {
    if (!this.active || !this.instanceId)
      throw new Error("No instance manipulation is active");
    const id = this.instanceId;
    const validated = transformSchema.parse(transform);
    this.store.previewGesture((baseline) => {
      instance(baseline, id).transform = validated;
      return baseline;
    });
  }
  commit() {
    if (this.active) this.store.commitGesture();
    this.instanceId = null;
  }
  cancel() {
    if (this.active) this.store.cancelGesture();
    this.instanceId = null;
  }
}
