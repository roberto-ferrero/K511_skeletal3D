import { Operation } from "./AbstractOperation";

import type { Graph, Component } from "@/types/pageGraph";

export default class EditComponent extends Operation<
  Partial<Component>,
  EditComponent
> {
  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;

    // Get the current component state from snapshot to create the inverse operation
    const currentComponent = snapshot.components.get(this.payload.client_id);
    if (!currentComponent) return null;

    // Create the inverse operation with current values of fields being changed
    const changedFields: Partial<Component> = {};
    for (const key in this.payload) {
      if (key in currentComponent) {
        const componentKey = key as keyof Component;
        const currentValue = currentComponent[componentKey];
        (changedFields as Record<string, unknown>)[componentKey] =
          typeof currentValue === "object" && currentValue !== null
            ? JSON.parse(JSON.stringify(currentValue))
            : currentValue;
      }
    }

    // Update the component with shallow merge for the component and metadata
    const updatedComponent = {
      ...currentComponent,
      ...this.payload,
      // If metadata is being updated, merge it with the existing metadata
      ...(this.payload.metadata && {
        metadata: { ...currentComponent.metadata, ...this.payload.metadata },
      }),
    } as Component;

    draft.components.set(this.payload.client_id, updatedComponent);

    // Return the inverse operation with the original values
    return new EditComponent(changedFields);
  }

  encode() {
    return { type: "edit_component", payload: this.payload } as const;
  }
}
