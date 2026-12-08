import type { Block, ClientId } from "@/types/pageGraph";

/**
 * Filters selected IDs to keep only "root" selections.
 * Removes any ID whose ancestor is also in the selection set.
 *
 * @param selectedIds - Set of selected block IDs
 * @param blocks - Map of all blocks
 * @returns Set of IDs that don't have any ancestor in the selection
 */
export function filterRootSelectedIds(
  selectedIds: Set<ClientId>,
  blocks: Map<ClientId, Block>,
): Set<ClientId> {
  const rootIds = new Set<ClientId>();

  for (const id of selectedIds) {
    if (!hasSelectedAncestor(id, selectedIds, blocks)) {
      rootIds.add(id);
    }
  }

  return rootIds;
}

export function hasSelectedAncestor(
  blockId: ClientId,
  selectedIds: Set<ClientId>,
  blocks: Map<ClientId, Block>,
): boolean {
  const block = blocks.get(blockId);
  if (!block || !block.parent_block_client_id) {
    return false;
  }

  if (selectedIds.has(block.parent_block_client_id)) {
    return true;
  }

  return hasSelectedAncestor(block.parent_block_client_id, selectedIds, blocks);
}

export function getDescendantsNotInSelection(
  blockId: ClientId,
  blockChildren: Map<ClientId, ClientId[]>,
  selectedIds: Set<ClientId>,
): ClientId[] {
  const descendants: ClientId[] = [];
  const childIds = blockChildren.get(blockId) || [];

  for (const childId of childIds) {
    if (!selectedIds.has(childId)) {
      descendants.push(childId);
      descendants.push(
        ...getDescendantsNotInSelection(childId, blockChildren, selectedIds),
      );
    }
  }

  return descendants;
}
