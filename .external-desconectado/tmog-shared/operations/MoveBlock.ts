import { Operation } from "./AbstractOperation";

import type { Graph } from "@/types/pageGraph";

export type MoveBlockPayload = {
  client_id: string;
  new_parent_id?: string;
  target_index?: number;
};

export default class MoveBlock extends Operation<MoveBlockPayload, MoveBlock> {
  apply(draft: Graph, snapshot: Graph) {
    const blockId = this.payload.client_id;
    if (!blockId) return null;

    const currentBlock = snapshot.blocks.get(blockId);
    if (!currentBlock) return null;

    const oldParentId = currentBlock.parent_block_client_id;
    const newParentId = this.payload.new_parent_id;

    let oldIndex: number;
    if (oldParentId) {
      const oldSiblings = snapshot.block_children.get(oldParentId) ?? [];
      oldIndex = oldSiblings.indexOf(blockId);
    } else {
      oldIndex = snapshot.block_ids.indexOf(blockId);
    }

    if (oldParentId) {
      const oldParentChildren = draft.block_children.get(oldParentId);
      if (oldParentChildren) {
        const index = oldParentChildren.indexOf(blockId);
        if (index > -1) {
          oldParentChildren.splice(index, 1);
        }
      }
    } else {
      const rootIndex = draft.block_ids.indexOf(blockId);
      if (rootIndex > -1) {
        draft.block_ids.splice(rootIndex, 1);
      }
    }

    const targetIndex = this.payload.target_index;

    if (newParentId) {
      if (!draft.block_children.has(newParentId)) {
        draft.block_children.set(newParentId, []);
      }
      const newSiblings = draft.block_children.get(newParentId)!;
      if (targetIndex !== undefined && targetIndex >= 0) {
        newSiblings.splice(
          Math.min(targetIndex, newSiblings.length),
          0,
          blockId,
        );
      } else {
        newSiblings.push(blockId);
      }
    } else {
      if (targetIndex !== undefined && targetIndex >= 0) {
        draft.block_ids.splice(
          Math.min(targetIndex, draft.block_ids.length),
          0,
          blockId,
        );
      } else {
        draft.block_ids.push(blockId);
      }
    }

    const draftBlock = draft.blocks.get(blockId);
    if (draftBlock) {
      draftBlock.parent_block_client_id = newParentId;
    }

    return new MoveBlock({
      client_id: blockId,
      new_parent_id: oldParentId,
      target_index: oldIndex >= 0 ? oldIndex : undefined,
    });
  }

  encode() {
    return { type: "move_block", payload: this.payload } as const;
  }
}
