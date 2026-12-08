import { Matrix4 } from "three";

import {
  Block,
  CameraMetadata,
  Object3dBlockMetadata,
} from "@/types/pageGraph";

const IDENTITY_MATRIX = new Matrix4().identity().toArray();

const metadata: Object3dBlockMetadata = {
  matrix: IDENTITY_MATRIX,
};
const blocks: Block[] = [
  { client_id: "1", type: "object3d", name: "Parent", metadata },
  {
    client_id: "2",
    type: "object3d",
    name: "Child 1",
    parent_block_client_id: "1",
    metadata,
  },
  {
    client_id: "3",
    type: "object3d",
    name: "Child 2",
    parent_block_client_id: "1",
    metadata,
  },
  {
    client_id: "4",
    type: "object3d",
    name: "Grandson 1",
    parent_block_client_id: "3",
    metadata,
  },
  { client_id: "5", type: "object3d", name: "Parent 2", metadata },
  {
    client_id: "6",
    type: "camera",
    name: "Camera",
    metadata: {
      type: "orthographic",
      matrix: IDENTITY_MATRIX,
    } as CameraMetadata,
  },
];
export const parentBlocks = blocks.filter(
  ({ parent_block_client_id }) => !parent_block_client_id,
);
export const blockChildMap = {
  "1": [blocks[1], blocks[2]],
  "3": [blocks[3]],
};
