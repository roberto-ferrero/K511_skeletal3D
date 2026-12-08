import type { NodeRole } from "@shared/constants/driveNodeRoles";

import { Operation } from "./AbstractOperation";
import { AddComponentAsset } from "./AddComponentAsset";

import type { Graph } from "@/types/pageGraph";

export interface RemoveComponentAssetPayload {
  component_client_id: string;
  role: NodeRole | string;
}

export class RemoveComponentAsset extends Operation<
  RemoveComponentAssetPayload,
  AddComponentAsset
> {
  apply(draft: Graph, snapshot: Graph): AddComponentAsset | null {
    const { component_client_id, role } = this.payload;

    if (!component_client_id || !role) {
      return null;
    }

    const snapshotComponent = snapshot.components.get(component_client_id);
    if (!snapshotComponent || snapshotComponent.deleted) {
      return null;
    }

    const draftComponent = draft.components.get(component_client_id);
    const existingComponents = draftComponent?.components_assets || [];

    const relationshipIndex = existingComponents.findIndex(
      (ca) =>
        ca.component_client_id === component_client_id && ca.role === role,
    );

    if (relationshipIndex === -1) {
      return null;
    }

    const removedRelationship = existingComponents[relationshipIndex];

    const updatedComponentAssets = [...existingComponents];
    updatedComponentAssets.splice(relationshipIndex, 1);

    const updatedComponent = {
      ...(draftComponent ?? snapshotComponent),
      components_assets: updatedComponentAssets,
    };

    draft.components.set(component_client_id, updatedComponent);

    return new AddComponentAsset({
      component_client_id,
      node_type: removedRelationship.node_type,
      node_id: removedRelationship.node_id,
      role: removedRelationship.role as NodeRole,
      metadata: removedRelationship.metadata,
    });
  }

  encode() {
    return {
      type: "remove_component_asset",
      payload: {
        component_client_id: this.payload.component_client_id,
        role: this.payload.role,
      },
    } as const;
  }
}
