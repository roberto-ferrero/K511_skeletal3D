import { AxisMapping, CommandMapping } from "./inputMappings";
import { Matrix4Tuple, Vec3 } from "./math";

export type ClientId = string;
export type UserId = string;

export type ComponentType =
  | "mesh"
  | "material"
  | "script"
  | "spritesheet"
  | "collider"
  | "rigidbody"
  | "audio"
  | "character_controller"
  | "tilemap"
  | "transform_constraint"
  | "camera_controller";

export type MeshType =
  | "plane"
  | "cube"
  | "sphere"
  | "rectangle"
  | "circle"
  | "triangle"
  | "polygon"
  | "custom";
export type MaterialType = "basic" | "standard";

export type DriveNodeType = "file" | "prefab" | "game_engine_script";

export type FileNodePayload = { url: string; url_expires_at: string };
export type PrefabNodePayload = { node_id: string; asset_id: string };
export type GameEngineScriptPayload = {
  current_version_id: string;
  wasm_url: string;
};
export type ComponentAssetPayload =
  | FileNodePayload
  | PrefabNodePayload
  | GameEngineScriptPayload
  | Record<string, unknown>;

export interface ComponentAssetLink {
  id: string;
  role: string;
  metadata: Record<string, unknown>;
  component_client_id: string;
  node_type: DriveNodeType;
  node_id: string;
  /** @deprecated Use node_id. Kept for backward-compat with legacy CMS-asset links. */
  asset_id?: string;
  payload: ComponentAssetPayload;
  inserted_at: string;
  updated_at: string;
}

export interface PlaneMeshMetadata {
  type: "plane";
  width: number;
  height: number;
}

export interface CubeMeshMetadata {
  type: "cube";
  width: number;
  height: number;
  depth: number;
}

export interface SphereMeshMetadata {
  type: "sphere";
  radius: number;
}

// --- 2D shapes (flat meshes in the local XY plane, facing +Z) ---------------
export interface RectangleMeshMetadata {
  type: "rectangle";
  width: number;
  height: number;
  visible?: boolean;
}

export interface CircleMeshMetadata {
  type: "circle";
  radius: number;
  segments?: number;
  visible?: boolean;
}

export interface TriangleMeshMetadata {
  type: "triangle";
  width: number;
  height: number;
  visible?: boolean;
}

export interface PolygonMeshMetadata {
  type: "polygon";
  radius: number;
  sides: number;
  visible?: boolean;
}

/**
 * A GLTF/GLB model supplied by a `mesh` asset linked through the `mesh` role.
 * The geometry lives in the file, so there are no dimensions here.
 */
export interface CustomMeshMetadata {
  type: "custom";
  visible?: boolean;
}

export type MeshMetadata =
  | PlaneMeshMetadata
  | CubeMeshMetadata
  | SphereMeshMetadata
  | RectangleMeshMetadata
  | CircleMeshMetadata
  | TriangleMeshMetadata
  | PolygonMeshMetadata
  | CustomMeshMetadata;

export type TextureFiltering = "nearest" | "linear";

export interface BasicMaterialMetadata {
  type: "basic";
  color: string;
  opacity: number;
  transparent?: boolean;
  textureFiltering?: TextureFiltering;
  borderColor?: string;
  borderWidth?: number;
  /** Inline texture used by no-code sprites, bypassing the asset link. */
  textureUrl?: string;
}

export interface StandardMaterialMetadata {
  type: "standard";
  color: string;
  roughness: number;
  metalness: number;
  opacity: number;
  transparent?: boolean;
  /** Inline texture used by no-code sprites, bypassing the asset link. */
  textureUrl?: string;
  textureFiltering?: TextureFiltering;
  borderColor?: string;
  borderWidth?: number;
}

export type MaterialMetadata = BasicMaterialMetadata | StandardMaterialMetadata;

export type ColliderShape = "ball" | "cuboid" | "capsule";

export interface ColliderMetadata {
  shape: ColliderShape;
  width: number;
  height: number;
  depth: number;
  radius: number;
  trigger: boolean;
  friction: number;
  restitution: number;
}

export type RigidbodyType =
  | "dynamic"
  | "fixed"
  | "kinematic_position_based"
  | "kinematic_velocity_based";

export interface RigidbodyMetadata {
  rigidbodyType: RigidbodyType;
  mass: number;
  linearDamping: number;
  angularDamping: number;
  lockTranslation: boolean;
  lockRotation: boolean;
  ccd: boolean;
}

export interface VariableDefinition {
  displayName: string;
  type: "float" | "int" | "text" | "checkbox";
  default: number | string | boolean;
}

export interface ScriptMetadata {
  variable_overrides?: Record<string, number | string | boolean>;
}

export type AudioPlayMode = "component" | "global2d";

export interface AudioTrackMetadata {
  name: string;
  volume?: number;
  pitch?: number;
  loop?: boolean;
  spatial?: boolean;
  refDistance?: number;
  maxDistance?: number;
  rolloffFactor?: number;
  playOnStart?: boolean;
}

export interface AudioMetadata {
  defaultVolume: number;
  playMode?: AudioPlayMode;
  tracks: AudioTrackMetadata[];
}

export interface CharacterControllerMetadata {
  radius: number;
  height: number;
  modelOffset: number;
  offset: number;
  maxSlopeClimbAngle: number;
  minSlopeSlideAngle: number;
  autostepEnabled: boolean;
  autostepMaxHeight: number;
  autostepMinWidth: number;
  autostepDynamicBodies: boolean;
  snapToGroundEnabled: boolean;
  snapToGroundDistance: number;
  applyImpulsesToDynamicBodies: boolean;
  gravityScale: number;
  speed: number;
  drag: number;
  airDrag: number;
}

export interface TilemapLayer {
  name: string;
  visible?: boolean;
  tiles: number[];
}

export interface TilemapMetadata {
  cols: number;
  rows: number;
  cellSize: number;
  tilesetCols: number;
  tilesetRows: number;
  layers: TilemapLayer[];
}

/** Reference to another block that a constraint/controller follows. */
export interface ConstraintTargetRef {
  targetBlockId?: string;
  /** Fallback lookup by block name (Messaging.findByName). */
  targetName?: string;
}

/** Shared smoothing knobs for follow/look-at behaviours. */
export interface ConstraintSmoothing {
  /** Approach time constant in seconds. 0 = instantaneous. */
  damping?: number;
  smoothTime?: number;
}

export type TransformConstraintMode = "follow" | "look_at" | "follow_and_look";

export interface TransformConstraintMetadata
  extends ConstraintTargetRef, ConstraintSmoothing {
  enabled: boolean;
  mode: TransformConstraintMode;
  offset?: Vec3;
  /** default true */
  followPosition?: boolean;
  /** default false */
  followRotation?: boolean;
  lookAtOffset?: Vec3;
  upVector?: Vec3;
  lockRotationAxes?: { x?: boolean; y?: boolean; z?: boolean };
}

export type CameraControllerMode = "static" | "follow" | "orbit";

export interface CameraControllerMetadata
  extends ConstraintTargetRef, ConstraintSmoothing {
  enabled: boolean;
  mode: CameraControllerMode;
  offset?: Vec3;
  lookAtOffset?: Vec3;
  distance?: number;
  minDistance?: number;
  maxDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  rotateSpeed?: number;
  zoomSpeed?: number;
  enablePlayerInput?: boolean;
}

interface ComponentMetadata {
  mesh: MeshMetadata;
  material: MaterialMetadata;
  script: ScriptMetadata;
  spritesheet: Record<string, unknown>;
  collider: ColliderMetadata;
  rigidbody: RigidbodyMetadata;
  audio: AudioMetadata;
  character_controller: CharacterControllerMetadata;
  tilemap: TilemapMetadata;
  transform_constraint: TransformConstraintMetadata;
  camera_controller: CameraControllerMetadata;
}

export type BaseComponent<TType extends ComponentType> = {
  type: TType;
  client_id: ClientId;
  block_id: string;
  metadata: ComponentMetadata[TType];
  components_assets?: ComponentAssetLink[];
  deleted?: boolean;
};

export type Component =
  | BaseComponent<"mesh">
  | BaseComponent<"material">
  | BaseComponent<"script">
  | BaseComponent<"spritesheet">
  | BaseComponent<"collider">
  | BaseComponent<"rigidbody">
  | BaseComponent<"audio">
  | BaseComponent<"character_controller">
  | BaseComponent<"tilemap">
  | BaseComponent<"transform_constraint">
  | BaseComponent<"camera_controller">;

export type BlockType = "object3d" | "camera" | "text" | "light";

export interface Object3dBlockMetadata {
  matrix: Matrix4Tuple;
  no_code_proxy?: boolean;
  no_code_root?: boolean;
  no_code_entity_id?: string;
  no_code_entity_type?: string;
}

export interface CameraMetadata extends Object3dBlockMetadata {
  type: "perspective" | "orthographic";
  // Main camera setting - if true, camera size matches canvas size
  main?: boolean; // (default: false)
  // Perspective camera parameters
  fov?: number;
  aspect?: number;
  near?: number;
  far?: number;
  // Orthographic camera parameters
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  // Common parameters
  zoom?: number; // Zoom factor
  // Editor display options
  showFrustum?: boolean; // (default: true)
}

/**
 * Where a text block takes its content from (#607). `text` stays the literal
 * source of truth and doubles as the fallback when a factsheet bind cannot be
 * resolved, so blocks without `bind` keep working unchanged.
 */
export type TextBind =
  | { kind: "literal"; value: string }
  | { kind: "factsheet_field"; key: string };

export interface TextBlockMetadata extends Object3dBlockMetadata {
  text: string;
  bind?: TextBind;
  fontSize?: number;
  fontWeight?: "normal" | "bold";
  color?: string;
}

export type LightType = "point" | "directional" | "spot" | "area";

interface BaseLightMetadata extends Object3dBlockMetadata {
  lightType: LightType;
  color: string;
  intensity: number;
  castShadow?: boolean;
  // Omitted = on; keeps pre-existing serialized light blocks lit.
  enabled?: boolean;
}

export interface PointLightMetadata extends BaseLightMetadata {
  lightType: "point";
  // 0 = infinite range; also used as the gizmo's radius circle
  distance: number;
  decay: number;
}

export interface DirectionalLightMetadata extends BaseLightMetadata {
  lightType: "directional";
}

export interface SpotLightMetadata extends BaseLightMetadata {
  lightType: "spot";
  distance: number;
  // cone half-angle in radians (max Math.PI / 2)
  angle: number;
  penumbra: number;
  decay: number;
}

export interface AreaLightMetadata extends BaseLightMetadata {
  lightType: "area";
  width: number;
  height: number;
}

export type LightMetadata =
  | PointLightMetadata
  | DirectionalLightMetadata
  | SpotLightMetadata
  | AreaLightMetadata;

export type BlockMetadata = {
  object3d: Object3dBlockMetadata;
  camera: CameraMetadata;
  text: TextBlockMetadata;
  light: LightMetadata;
};

type BaseBlock<TType extends BlockType> = {
  type: TType;
  name: string;
  client_id: ClientId;
  metadata: BlockMetadata[TType];
  parent_block_client_id?: string;
  components?: Component[];
  deleted?: boolean;
};

export type Block =
  | BaseBlock<"object3d">
  | BaseBlock<"camera">
  | BaseBlock<"text">
  | BaseBlock<"light">;

export type SceneMode = "2d" | "3d";

export type PageMetadata = {
  scene_mode?: SceneMode;
  [key: string]: unknown;
};

export type EnvironmentPresetName =
  | "apartment"
  | "city"
  | "dawn"
  | "forest"
  | "lobby"
  | "night"
  | "park"
  | "studio"
  | "sunset"
  | "warehouse";

export interface SceneEnvironmentSettings {
  ambientColor: string;
  ambientIntensity: number;
  environmentPreset: EnvironmentPresetName;
  environmentIntensity: number;
  environmentEnabled: boolean;
  fogType: FogType;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  fogDensity: number;
}

export type Page = {
  id?: string;
  name: string;
  client_id: string;
  metadata: PageMetadata;
  index?: number;
  deleted?: boolean;
  blocks?: Block[];
};

export type ProjectMetadata = {
  keep_proportions: boolean;
  width: number;
  height: number;
  ratio: string;
  files?: string[];
  tags: string[];
  command_mappings: CommandMapping[];
  axis_mappings: AxisMapping[];
  lock_z_axis?: boolean;
  scene_environment?: SceneEnvironmentSettings;
};

export interface ProjectDimensions {
  width: number;
  height: number;
  keepProportions: boolean;
  ratio: string;
}

export type AssetType =
  | "script"
  | "texture"
  | "audio"
  | "tileset"
  | "mesh"
  | "unknown";

export type FogType = "none" | "linear" | "exponential";

export type AssetVersion = {
  id: string;
  asset_id: string;
  file_name: string;
  file_type: string;
  file_url: string;
  metadata: Record<string, unknown>;
  version_number: number;
  label: string | null;
  inserted_at: string;
  created_at: string;
  /** Raster thumbnail when generated — independent of `file_type` (a mesh is not `image/*`). */
  preview_url?: string | null;
};

export interface CompilationError {
  line: number;
  column: number;
  message: string;
}

export interface UploadVersionResponse {
  version: AssetVersion;
  compilation?: {
    success: boolean;
    errors?: CompilationError[];
  };
}

export interface CompilationErrorResponse {
  error: string;
  compilation: {
    success: false;
    errors: CompilationError[];
  };
}

/**
 * Non-fatal note attached to an uploaded version by the import pipeline
 * (`AssetVersion.import_warnings`). `message_key` is an i18n key; `message` is
 * a server-rendered fallback for codes the front does not know yet.
 */
export type ImportWarning = {
  code: string;
  message_key?: string;
  message?: string;
};

export type Asset = {
  id: string;
  asset_type: AssetType;
  current_version_id: string;
  // Flat fields from current_version (kept for backward compat with Inertia serialization)
  file_name: string;
  file_type: string;
  file_url: string;
  metadata: Record<string, unknown>;
  inserted_at: string;
  updated_at: string;
  /** Absent until a preview is generated — never gate consumption on it (#519). */
  preview_url?: string | null;
  import_warnings?: ImportWarning[] | null;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  project_type: string;
  status: string;
  favorite: boolean;
  // The API returns null for projects created before the metadata embed existed.
  // Normalize with `normalizeProjectMetadata` before reading width/height.
  metadata: ProjectMetadata | null;
  assets?: Asset[];
  pages?: Page[];
  permissions?: { can_edit: boolean };
  factsheet_id?: string | null;
};

// `metadata` is non-nullable here: `initializeGraph` normalizes it, so every
// graph consumer can read width/height directly.
export type Graph = Omit<Project, "pages" | "metadata"> & {
  metadata: ProjectMetadata;
  // The "current page" `client_id` that we're "editing"
  page_client_id: ClientId;
  // The "selected block" `client_id` for UI selection state (backward compatibility)
  selected_block_client_id: ClientId | null;
  // Multi-selection: Set of selected block client IDs
  multiselected_block_client_ids: Set<ClientId>;
  // Project lock that will be "taken" when a user is editing any of the allowed
  // fields within the entity, we need this otherwise more than one user could be
  // editing the project properties at the same time, and we honestly don't want
  // that until we at least support better OT implementation in the future.
  // This is the `User.id` editing the project's properties, name, etc.
  editing_lock: UserId | null;
  // The O(1) lookup map for the pages' base data.
  pages: Map<ClientId, Page>;
  // An array of page `client_id`s that will indicate the order of the pages and
  // how they should be rendered in the pages panel.
  page_ids: ClientId[];
  // The O(1) lookup map for a given page's blocks
  // This only ever has the "currentPage"'s blocks, nothing else,
  // this is so that we can avoid stale data for the time being.
  blocks: Map<ClientId, Block>;
  // This represents the "root" block ids present in the page (blocks with no parent).
  // The rest of the items will be looked up in a `O(1)` fashion
  // when looping through this `blockIds` client ids and then
  // finding child blocks by filtering blocks with matching parent_block_id
  block_ids: ClientId[];
  // Helper map for quick lookup of child blocks by parent client_id
  // parent_client_id -> [child_client_id1, child_client_id2, ...]
  block_children: Map<ClientId, ClientId[]>;
  // The O(1) lookup map for components by component ID
  // This contains all components for the current page's blocks
  components: Map<ClientId, Component>;
  // Block-centric component organization: blockId -> [componentId1, componentId2, ...]
  // Provides O(1) lookup for "get all components in a block"
  block_components: Map<ClientId, ClientId[]>;
  // A map that tells us what pages are being "edited" and by whom.
  // This will be in synced with the `Phoenix.Presence`.
  page_owners: Map<ClientId, UserId>;
  // A map that tells us what users are currently in what pages.
  // This will be useful to handle the "ownership" system to
  // change the `pageOwners`.
  page_users: Map<ClientId, Set<UserId>>;
};
