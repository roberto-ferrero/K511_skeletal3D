import { Operation } from "./AbstractOperation";
import RestoreBlock from "./RestoreBlock";

import type { Block, Graph } from "@/types/pageGraph";

type Payload = Pick<Block, "client_id">;

export class DeleteBlock extends Operation<Payload, RestoreBlock> {
  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;

    // Read from snapshot to get current state
    const block = snapshot.blocks.get(this.payload.client_id);
    if (!block) return null;

    const deletedBlock = { ...block, deleted: true };
    draft.blocks.set(this.payload.client_id, deletedBlock);

    // Clean up selection for deleted block
    draft.multiselected_block_client_ids.delete(this.payload.client_id);
    if (draft.selected_block_client_id === this.payload.client_id) {
      draft.selected_block_client_id = null;
    }

    // Remove the block from the appropriate structure (root blocks or parent's children)
    if (!block.parent_block_client_id) {
      // Remove from root block_ids array
      const blockIndex = draft.block_ids.indexOf(this.payload.client_id);
      if (blockIndex > -1) {
        draft.block_ids.splice(blockIndex, 1);
      }
    } else {
      // Remove from parent's children
      const parentChildren = draft.block_children.get(
        block.parent_block_client_id,
      );
      if (parentChildren) {
        const index = parentChildren.indexOf(this.payload.client_id);
        if (index > -1) {
          parentChildren.splice(index, 1);
        }
      }
    }

    // Also remove any child blocks - they should cascade delete
    const children = snapshot.block_children.get(this.payload.client_id) || [];
    children.forEach((childId) => {
      const childBlock = snapshot.blocks.get(childId);
      if (childBlock && !childBlock.deleted) {
        draft.blocks.set(childId, { ...childBlock, deleted: true });
        // Clean up selection for cascade-deleted children
        draft.multiselected_block_client_ids.delete(childId);
        if (draft.selected_block_client_id === childId) {
          draft.selected_block_client_id = null;
        }
      }
    });

    // Clear the children map for this block
    draft.block_children.delete(this.payload.client_id);

    // Return the inverse operation (RestoreBlock) to support undo
    return new RestoreBlock({ ...this.payload });
  }

  encode() {
    return { type: "delete_block", payload: this.payload } as const;
  }
}
