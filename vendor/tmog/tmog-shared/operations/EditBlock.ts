import { Operation } from "./AbstractOperation";

import type { Graph, Block } from "@/types/pageGraph";

export type EditBlockPayload = Partial<Block> & {
  target_index?: number;
};

export default class EditBlock extends Operation<EditBlockPayload, EditBlock> {
  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;

    const currentBlock = snapshot.blocks.get(this.payload.client_id);
    if (!currentBlock) return null;

    const blockId = this.payload.client_id;

    const changedFields: EditBlockPayload = {};
    for (const key in this.payload) {
      if (key === "target_index") continue; // Don't copy target_index directly
      if (key in currentBlock) {
        const blockKey = key as keyof Block;
        (changedFields as Record<string, unknown>)[blockKey] = currentBlock[
          blockKey
        ] as unknown;
      }
    }

    // Metadata is shallow-merged, so restoring the old object alone would keep
    // keys this edit adds (e.g. a text `bind`). Clear them explicitly.
    if (this.payload.metadata && changedFields.metadata) {
      const previousMetadata = changedFields.metadata as unknown as Record<
        string,
        unknown
      >;
      const addedKeys = Object.keys(this.payload.metadata).filter(
        (key) => !(key in previousMetadata),
      );
      if (addedKeys.length > 0) {
        changedFields.metadata = {
          ...Object.fromEntries(addedKeys.map((key) => [key, undefined])),
          ...previousMetadata,
        } as unknown as Block["metadata"];
      }
    }

    // Also capture parent_block_client_id for inverse if it's being explicitly set
    // (even to undefined/null for unparenting)
    if ("parent_block_client_id" in this.payload) {
      changedFields.parent_block_client_id =
        currentBlock.parent_block_client_id;
    }

    if (this.payload.target_index !== undefined) {
      const currentParentId = currentBlock.parent_block_client_id;
      const siblingList = currentParentId
        ? (snapshot.block_children.get(currentParentId) ?? [])
        : snapshot.block_ids;
      const currentIndex = siblingList.indexOf(blockId);
      if (currentIndex !== -1) {
        changedFields.target_index = currentIndex;
      }
    }

    // Update the block with shallow merge for the block and metadata
    // Note: explicitly handle parent_block_client_id since undefined doesn't overwrite in spread
    // Also exclude target_index from block update (it's not a block field)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { target_index, ...blockPayload } = this.payload;
    const updatedBlock = {
      ...currentBlock,
      ...blockPayload,
      // If metadata is being updated, merge it with the existing metadata
      ...(blockPayload.metadata && {
        metadata: { ...currentBlock.metadata, ...blockPayload.metadata },
      }),
      // Explicitly set parent_block_client_id if it's in the payload (handles undefined/null)
      ...("parent_block_client_id" in blockPayload && {
        parent_block_client_id:
          blockPayload.parent_block_client_id ?? undefined,
      }),
    } as Block;

    // Handle parent changes if parent_block_client_id is being updated
    const oldParentId = currentBlock.parent_block_client_id;
    const newParentId = updatedBlock.parent_block_client_id;
    const parentChanged = oldParentId !== newParentId;

    if (parentChanged) {
      // Remove from old parent's children or root blocks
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
        const newParentChildren = draft.block_children.get(newParentId)!;
        if (
          targetIndex !== undefined &&
          targetIndex >= 0 &&
          targetIndex <= newParentChildren.length
        ) {
          newParentChildren.splice(targetIndex, 0, blockId);
        } else {
          newParentChildren.push(blockId);
        }
      } else {
        if (
          targetIndex !== undefined &&
          targetIndex >= 0 &&
          targetIndex <= draft.block_ids.length
        ) {
          draft.block_ids.splice(targetIndex, 0, blockId);
        } else {
          draft.block_ids.push(blockId);
        }
      }
    } else if (this.payload.target_index !== undefined) {
      const parentId = currentBlock.parent_block_client_id;
      const siblingList = parentId
        ? (draft.block_children.get(parentId) ?? [])
        : draft.block_ids;

      const currentIndex = siblingList.indexOf(blockId);
      const targetIndex = this.payload.target_index;

      if (currentIndex !== -1 && currentIndex !== targetIndex) {
        // Remove from current position
        siblingList.splice(currentIndex, 1);
        // Insert at new position (adjust for removal if needed)
        const adjustedIndex =
          targetIndex > currentIndex ? targetIndex : targetIndex;
        siblingList.splice(
          Math.min(adjustedIndex, siblingList.length),
          0,
          blockId,
        );
      }
    }

    draft.blocks.set(blockId, updatedBlock);

    return new EditBlock(changedFields);
  }

  encode() {
    return { type: "edit_block", payload: this.payload } as const;
  }
}
