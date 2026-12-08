import { Operation } from "./AbstractOperation";
import { DeleteBlock } from "./DeleteBlock";

import type { Block, Graph } from "@/types/pageGraph";

type Payload = Pick<Block, "client_id">;

export class RestoreBlock extends Operation<Payload, DeleteBlock> {
  private pageId?: string;

  apply(draft: Graph, snapshot: Graph) {
    // Store the page_id for encoding
    this.pageId = snapshot.page_client_id;

    if (!this.payload.client_id) return null;

    // Read from snapshot to get current state
    const block = snapshot.blocks.get(this.payload.client_id);
    if (!block || !block.deleted) return null;

    // Restore block by removing deleted flag
    const restoredBlock = { ...block };
    delete restoredBlock.deleted;
    draft.blocks.set(this.payload.client_id, restoredBlock);

    // Add back to the appropriate structure (root blocks or parent's children)
    if (!restoredBlock.parent_block_client_id) {
      // Add to root block_ids if not already present
      if (!draft.block_ids.includes(this.payload.client_id)) {
        draft.block_ids.push(this.payload.client_id);
      }
    } else {
      // Add to parent's children if parent exists and is not deleted
      const parentId = restoredBlock.parent_block_client_id;
      const parentBlock = snapshot.blocks.get(parentId);

      if (parentBlock && !parentBlock.deleted) {
        if (!draft.block_children.has(parentId)) {
          draft.block_children.set(parentId, []);
        }
        const parentChildren = draft.block_children.get(parentId)!;
        if (!parentChildren.includes(this.payload.client_id)) {
          parentChildren.push(this.payload.client_id);
        }
      } else {
        // Parent doesn't exist or is deleted, restore as root block
        restoredBlock.parent_block_client_id = undefined;
        draft.blocks.set(this.payload.client_id, restoredBlock);
        if (!draft.block_ids.includes(this.payload.client_id)) {
          draft.block_ids.push(this.payload.client_id);
        }
      }
    }

    return new DeleteBlock({ ...restoredBlock });
  }

  encode() {
    return {
      type: "restore_block",
      payload: { ...this.payload, page_id: this.pageId },
    } as const;
  }
}

export default RestoreBlock;
