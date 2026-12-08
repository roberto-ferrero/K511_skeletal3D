import type AddPage from "./AddPage";
import type DeletePage from "./DeletePage";
import type UpdatePage from "./UpdatePage";
import type RestorePage from "./RestorePage";
import type AddBlock from "./AddBlock";
import type { DeleteBlock } from "./DeleteBlock";
import type RestoreBlock from "./RestoreBlock";
import type EditBlock from "./EditBlock";
import type MoveBlock from "./MoveBlock";
import type AddComponent from "./AddComponent";
import type { DeleteComponent } from "./DeleteComponent";
import type RestoreComponent from "./RestoreComponent";
import type EditComponent from "./EditComponent";
import type { AddComponentAsset } from "./AddComponentAsset";
import type { RemoveComponentAsset } from "./RemoveComponentAsset";
import type ApplyComposite from "./ApplyComposite";

import type { Page } from "@/types/pageGraph";

export type PartialPage = Partial<Page> & { client_id: string };

export type PresentationOperation =
  | AddPage
  | DeletePage
  | UpdatePage
  | RestorePage
  | DeleteBlock
  | RestoreBlock
  | AddBlock
  | EditBlock
  | MoveBlock
  | AddComponent
  | DeleteComponent
  | RestoreComponent
  | EditComponent
  | AddComponentAsset
  | RemoveComponentAsset
  | ApplyComposite;

export type Operation = PresentationOperation;

type BaseEncodedOperation =
  | ReturnType<typeof AddPage.prototype.encode>
  | ReturnType<typeof DeletePage.prototype.encode>
  | ReturnType<typeof UpdatePage.prototype.encode>
  | ReturnType<typeof RestorePage.prototype.encode>
  | ReturnType<typeof DeleteBlock.prototype.encode>
  | ReturnType<typeof RestoreBlock.prototype.encode>
  | ReturnType<typeof AddBlock.prototype.encode>
  | ReturnType<typeof EditBlock.prototype.encode>
  | ReturnType<typeof MoveBlock.prototype.encode>
  | ReturnType<typeof AddComponent.prototype.encode>
  | ReturnType<typeof DeleteComponent.prototype.encode>
  | ReturnType<typeof RestoreComponent.prototype.encode>
  | ReturnType<typeof EditComponent.prototype.encode>
  | ReturnType<typeof AddComponentAsset.prototype.encode>
  | ReturnType<typeof RemoveComponentAsset.prototype.encode>;

export interface ApplyCompositeEncodedPayload {
  operations: EncodedOperation[];
}

interface ApplyCompositeEncoded {
  readonly type: "apply_composite";
  readonly payload: ApplyCompositeEncodedPayload;
}

export type EncodedOperation = BaseEncodedOperation | ApplyCompositeEncoded;
