import { Operation } from "./AbstractOperation";
import RestoreComponent from "./RestoreComponent";

import type { Component, Graph } from "@/types/pageGraph";

export class DeleteComponent extends Operation<Component, RestoreComponent> {
  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;

    // Read from snapshot to get current state
    const component = snapshot.components.get(this.payload.client_id);
    if (!component) return null;

    const deletedComponent = { ...component, deleted: true };
    draft.components.set(this.payload.client_id, deletedComponent);

    // Remove the component from the block_components array so it doesn't render
    if (component.block_id) {
      const blockComponents = draft.block_components.get(component.block_id);
      if (blockComponents) {
        const componentIndex = blockComponents.indexOf(this.payload.client_id);
        if (componentIndex > -1) {
          blockComponents.splice(componentIndex, 1);
          draft.block_components.set(component.block_id, blockComponents);
        }
      }
    }

    // Return the inverse operation (RestoreComponent) to support undo
    return new RestoreComponent({ ...this.payload });
  }

  encode() {
    return { type: "delete_component", payload: this.payload } as const;
  }
}
