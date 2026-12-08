import { Operation } from "./AbstractOperation";
import { DeleteComponent } from "./DeleteComponent";

import type { Component, Graph } from "@/types/pageGraph";

export class RestoreComponent extends Operation<Component, DeleteComponent> {
  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;

    // Read from snapshot to get current state
    const component = snapshot.components.get(this.payload.client_id);
    if (!component || !component.deleted) return null;

    // Restore component by removing deleted flag
    const restoredComponent = { ...component };
    delete restoredComponent.deleted;
    draft.components.set(this.payload.client_id, restoredComponent);

    // Add back to block_components if not already present
    if (restoredComponent.block_id) {
      const blockComponents =
        draft.block_components.get(restoredComponent.block_id) || [];
      if (!blockComponents.includes(this.payload.client_id)) {
        blockComponents.push(this.payload.client_id);
        draft.block_components.set(restoredComponent.block_id, blockComponents);
      }
    }

    return new DeleteComponent({ ...restoredComponent });
  }

  encode() {
    return { type: "restore_component", payload: this.payload } as const;
  }
}

export default RestoreComponent;
