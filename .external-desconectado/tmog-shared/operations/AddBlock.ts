import { Operation } from "./AbstractOperation";
import { DeleteBlock } from "./DeleteBlock";

import type { Graph, Block } from "@/types/pageGraph";

type AddBlockPayload = Block & { target_index?: number };

export default class AddBlock extends Operation<AddBlockPayload, DeleteBlock> {
  private pageId?: string;

  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;
    if (snapshot.block_ids.includes(this.payload.client_id)) return null;

    this.pageId = snapshot.page_client_id;

    const { target_index, ...blockData } = this.payload;
    const block: Block = { ...blockData };

    draft.blocks.set(this.payload.client_id, block);

    if (!block.parent_block_client_id) {
      // Root level block
      if (target_index !== undefined && target_index >= 0) {
        draft.block_ids.splice(target_index, 0, this.payload.client_id);
      } else {
        draft.block_ids.push(this.payload.client_id);
      }
    } else {
      const parentId = block.parent_block_client_id;
      if (!draft.block_children.has(parentId)) {
        draft.block_children.set(parentId, []);
      }
      const children = draft.block_children.get(parentId)!;
      if (target_index !== undefined && target_index >= 0) {
        children.splice(target_index, 0, this.payload.client_id);
      } else {
        children.push(this.payload.client_id);
      }
    }

    return new DeleteBlock({ ...block });
  }

  encode() {
    return {
      type: "add_block",
      payload: { ...this.payload, page_id: this.pageId },
    } as const;
  }
}
