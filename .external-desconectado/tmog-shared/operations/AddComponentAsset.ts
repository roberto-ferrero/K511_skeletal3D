import type { NodeRole } from "@shared/constants/driveNodeRoles";

import { Operation } from "./AbstractOperation";
import { RemoveComponentAsset } from "./RemoveComponentAsset";

import type {
  ComponentAssetLink,
  DriveNodeType,
  Graph,
} from "@/types/pageGraph";

export interface AddComponentAssetPayload {
  component_client_id: string;
  node_type: DriveNodeType;
  node_id: string;
  role: NodeRole | string;
  metadata?: Record<string, unknown>;
  /** Optimistic payload to populate the ComponentAssetLink immediately at pick time (Option A). */
  linkPayload?: Record<string, unknown>;
}

export class AddComponentAsset extends Operation<
  AddComponentAssetPayload,
  RemoveComponentAsset
> {
  apply(draft: Graph, snapshot: Graph): RemoveComponentAsset | null {
    const {
      component_client_id,
      node_type,
      node_id,
      role,
      metadata = {},
    } = this.payload;

    if (!component_client_id || !node_type || !node_id || !role) {
      return null;
    }

    const snapshotComponent = snapshot.components.get(component_client_id);
    if (!snapshotComponent || snapshotComponent.deleted) {
      return null;
    }

    const draftComponent = draft.components.get(component_client_id);
    const existingComponents = draftComponent?.components_assets || [];

    const existingRelationship = existingComponents.find(
      (ca) =>
        ca.node_id === node_id &&
        ca.node_type === node_type &&
        ca.role === role,
    );

    if (existingRelationship) {
      return null;
    }

    // Replace existing link with same role (upsert)
    const filteredComponents = existingComponents.filter(
      (ca) =>
        !(ca.component_client_id === component_client_id && ca.role === role),
    );

    const now = new Date().toISOString();
    const newComponentAsset: ComponentAssetLink = {
      id: crypto.randomUUID(),
      component_client_id,
      node_type,
      node_id,
      role,
      metadata,
      payload: this.payload.linkPayload ?? {},
      inserted_at: now,
      updated_at: now,
    };

    const updatedComponent = {
      ...(draftComponent ?? snapshotComponent),
      components_assets: [...filteredComponents, newComponentAsset],
    };

    draft.components.set(component_client_id, updatedComponent);

    return new RemoveComponentAsset({
      component_client_id,
      role,
    });
  }

  encode() {
    return {
      type: "add_component_asset",
      payload: {
        component_client_id: this.payload.component_client_id,
        node_type: this.payload.node_type,
        node_id: this.payload.node_id,
        role: this.payload.role,
        metadata: this.payload.metadata ?? {},
      },
    } as const;
  }
}
