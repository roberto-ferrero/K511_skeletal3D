import { match } from "ts-pattern";

import AddPage from "./AddPage";
import DeletePage from "./DeletePage";
import UpdatePage from "./UpdatePage";
import RestorePage from "./RestorePage";
import AddBlock from "./AddBlock";
import { DeleteBlock } from "./DeleteBlock";
import RestoreBlock from "./RestoreBlock";
import EditBlock from "./EditBlock";
import MoveBlock from "./MoveBlock";
import AddComponent from "./AddComponent";
import { DeleteComponent } from "./DeleteComponent";
import RestoreComponent from "./RestoreComponent";
import EditComponent from "./EditComponent";
import { AddComponentAsset } from "./AddComponentAsset";
import { RemoveComponentAsset } from "./RemoveComponentAsset";
import ApplyComposite from "./ApplyComposite";
import type { EncodedOperation, PresentationOperation } from "./types";

export function decodeOperation(
  encoded: EncodedOperation,
): PresentationOperation {
  return match(encoded)
    .with({ type: "add_page" }, ({ payload }) => new AddPage(payload))
    .with({ type: "delete_page" }, ({ payload }) => new DeletePage(payload))
    .with({ type: "update_page" }, ({ payload }) => new UpdatePage(payload))
    .with({ type: "restore_page" }, ({ payload }) => new RestorePage(payload))
    .with({ type: "add_block" }, ({ payload }) => new AddBlock(payload))
    .with({ type: "delete_block" }, ({ payload }) => new DeleteBlock(payload))
    .with({ type: "restore_block" }, ({ payload }) => new RestoreBlock(payload))
    .with({ type: "edit_block" }, ({ payload }) => new EditBlock(payload))
    .with({ type: "move_block" }, ({ payload }) => new MoveBlock(payload))
    .with({ type: "add_component" }, ({ payload }) => new AddComponent(payload))
    .with(
      { type: "delete_component" },
      ({ payload }) => new DeleteComponent(payload),
    )
    .with(
      { type: "restore_component" },
      ({ payload }) => new RestoreComponent(payload),
    )
    .with(
      { type: "edit_component" },
      ({ payload }) => new EditComponent(payload),
    )
    .with(
      { type: "add_component_asset" },
      ({ payload }) => new AddComponentAsset(payload),
    )
    .with(
      { type: "remove_component_asset" },
      ({ payload }) => new RemoveComponentAsset(payload),
    )
    .with(
      { type: "apply_composite" },
      ({ payload }) =>
        new ApplyComposite({
          operations: payload.operations.map((encoded) =>
            decodeOperation(encoded),
          ),
        }),
    )
    .exhaustive();
}
