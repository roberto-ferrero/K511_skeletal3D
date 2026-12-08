import { Operation } from "./AbstractOperation";
import { DeleteComponent } from "./DeleteComponent";

import type { Graph, Component } from "@/types/pageGraph";

export default class AddComponent extends Operation<
  Component,
  DeleteComponent
> {
  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;
    if (!this.payload.block_id) return null;
    if (snapshot.components.has(this.payload.client_id)) return null;

    // Create the component with all provided data
    const component: Component = { ...this.payload };

    // Add to components map
    draft.components.set(this.payload.client_id, component);

    // Add to block_components map for O(1) block-to-components lookup
    const blockComponents =
      draft.block_components.get(this.payload.block_id) || [];
    blockComponents.push(this.payload.client_id);
    draft.block_components.set(this.payload.block_id, blockComponents);

    return new DeleteComponent({ ...component });
  }

  encode() {
    return { type: "add_component", payload: this.payload } as const;
  }
}
