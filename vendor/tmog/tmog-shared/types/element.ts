/**
 * Element type definitions for the game editor.
 *
 * Elements are project-level templates that store metadata for creating
 * game objects in scenes. When instantiated, an Element defines a hierarchy
 * of blocks with their components and asset references.
 */

export type BlockType = "object3d" | "camera" | "text" | "light";

export type ComponentType =
  | "mesh"
  | "material"
  | "script"
  | "spritesheet"
  | "collider"
  | "rigidbody";

export type BlockMetadata = {
  object3d?: {
    matrix: number[];
  };
  camera?: {
    fov?: number;
    near?: number;
    far?: number;
  };
  text?: {
    text?: string;
  };
  [key: string]: unknown;
};

export type ComponentMetadata = {
  mesh?: {
    type: string;
    width?: number;
    height?: number;
    depth?: number;
    radius?: number;
    [key: string]: unknown;
  };
  material?: {
    type: string;
    color?: string;
    roughness?: number;
    metalness?: number;
    opacity?: number;
    [key: string]: unknown;
  };
  script?: Record<string, unknown>;
  spritesheet?: {
    animations: Record<
      string,
      { frameSize: { width: number; height: number }; frames: number[] }
    >;
    eventGroups?: Record<
      string,
      { frames: number[]; mode: "event" | "message" }
    >;
    cols?: number;
  };
};

export type ElementComponent = {
  type: ComponentType;
  metadata: Partial<Record<ComponentType, unknown>>;
  node_type?: string;
  node_id?: string;
};

export type ElementTemplate = {
  id?: string;
  type: BlockType;
  name: string;
  metadata: BlockMetadata;
  components?: ElementComponent[];
  children?: ElementTemplate[];
};

export type Element = {
  id: string;
  project_id: string;
  name: string;
  tags: string[];
  template: ElementTemplate;
  inserted_at: string;
  updated_at: string;
};

export type CreateElementParams = {
  name: string;
  tags?: string[];
  template: ElementTemplate;
};

export type UpdateElementParams = Partial<CreateElementParams>;
