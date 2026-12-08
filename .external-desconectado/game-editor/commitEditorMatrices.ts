import { applyOperation, useGameEditorStore } from "@stores/useGameEditorStore";
import EditBlock from "@shared/operations/EditBlock";
import ApplyComposite from "@shared/operations/ApplyComposite";

import type { TransformEdit } from "./TimelineSession";

export function commitEditorMatrices(
  matrices: ReturnType<TransformEdit["commit"]>,
) {
  const graph = useGameEditorStore.getState().graph;
  if (!matrices || !graph) return;
  const operations = [...matrices].flatMap(([id, matrix]) => {
    const block = graph.blocks.get(id);
    return block &&
      !block.deleted &&
      matrix.some(
        (value, index) => Math.abs(value - block.metadata.matrix[index]) > 1e-9,
      )
      ? [
          new EditBlock({
            client_id: id,
            metadata: { ...block.metadata, matrix },
          }),
        ]
      : [];
  });
  if (operations.length) applyOperation(new ApplyComposite({ operations }));
}
