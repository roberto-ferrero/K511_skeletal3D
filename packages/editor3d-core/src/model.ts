import { z } from "zod";

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };
const json: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.null(),
    z.boolean(),
    z.number().finite(),
    z.string(),
    z.array(json),
    z.record(json),
  ]),
);
export const idSchema = z
  .string()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/, "Invalid stable ID");
const name = z.string().trim().min(1).max(160);
const vector = z.tuple([
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
]);
export const transformSchema = z
  .object({
    position: vector,
    rotation: z
      .tuple([
        z.number().finite(),
        z.number().finite(),
        z.number().finite(),
        z.number().finite(),
      ])
      .refine(
        (q) => Math.abs(Math.hypot(...q) - 1) < 0.0001,
        "Quaternion must be normalized",
      ),
    scale: vector.refine(
      (s) => s.every((value) => Math.abs(value) > 1e-9),
      "Scale must be invertible",
    ),
  })
  .strict();
export type Transform = z.infer<typeof transformSchema>;
export const identityTransform = (): Transform => ({
  position: [0, 0, 0],
  rotation: [0, 0, 0, 1],
  scale: [1, 1, 1],
});

export const targetSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("root"), occurrenceIds: z.array(idSchema) })
    .strict(),
  z
    .object({
      kind: z.literal("node"),
      occurrenceIds: z.array(idSchema),
      id: idSchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("bone"),
      occurrenceIds: z.array(idSchema),
      id: idSchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("control"),
      occurrenceIds: z.array(idSchema),
      id: idSchema,
    })
    .strict(),
]);
export type TargetAddress = z.infer<typeof targetSchema>;
export const targetKey = (target: TargetAddress): string =>
  JSON.stringify(
    target.kind === "root"
      ? [target.occurrenceIds, target.kind]
      : [target.occurrenceIds, target.kind, target.id],
  );

const overrideSchema = z
  .object({
    target: targetSchema,
    propertyPath: z.array(z.string().min(1)).min(1),
    value: json,
  })
  .strict();
export type PropertyOverride = z.infer<typeof overrideSchema>;
const nodeSchema = z
  .object({
    id: idSchema,
    name,
    parentId: idSchema.nullable(),
    assetId: idSchema,
    transform: transformSchema,
    visible: z.boolean(),
    overrides: z.array(overrideSchema).optional(),
  })
  .strict();
export type AssemblyNode = z.infer<typeof nodeSchema>;
const boneSchema = z
  .object({
    id: idSchema,
    name,
    parentId: idSchema.nullable(),
    rest: transformSchema,
    length: z.number().finite().positive(),
  })
  .strict();
const controlSchema = z
  .object({
    id: idSchema,
    name,
    transform: transformSchema,
  })
  .strict();
const rigSchema = z
  .object({
    version: z.literal(1),
    bones: z.array(boneSchema),
    controls: z.array(controlSchema),
    bindings: z.array(
      z
        .object({
          target: targetSchema,
          boneId: idSchema,
          offset: transformSchema,
        })
        .strict(),
    ),
    chains: z.array(
      z
        .object({
          id: idSchema,
          rootBoneId: idSchema,
          midBoneId: idSchema,
          targetControlId: idSchema,
          poleControlId: idSchema,
          mode: z.enum(["fk", "ik"]),
        })
        .strict(),
    ),
  })
  .strict();
export type Rig = z.infer<typeof rigSchema>;
const clipSchema = z
  .object({
    id: idSchema,
    name,
    sheetId: idSchema,
    timeline: z
      .object({
        definitionVersion: z.literal("0.4.0"),
        revisionHistory: z.array(z.string()),
        sheetsById: z.record(json),
      })
      .strict(),
    targets: z.array(
      z.object({ objectKey: z.string().min(1), target: targetSchema }).strict(),
    ),
  })
  .strict();
export type AnimationClip = z.infer<typeof clipSchema>;
const eventSource = z.discriminatedUnion("type", [
  z.object({ type: z.literal("click") }).strict(),
  z.object({ type: z.literal("custom"), name }).strict(),
  z.object({ type: z.literal("complete"), clipId: idSchema }).strict(),
  z
    .object({ type: z.literal("marker"), clipId: idSchema, markerId: idSchema })
    .strict(),
]);
const eventAction = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("play"),
      occurrenceIds: z.array(idSchema),
      clipId: idSchema,
      policy: z.enum(["replace", "ignore"]),
    })
    .strict(),
  z
    .object({ type: z.literal("stop"), occurrenceIds: z.array(idSchema) })
    .strict(),
  z
    .object({
      type: z.literal("emit"),
      occurrenceIds: z.array(idSchema),
      name,
      payload: json,
    })
    .strict(),
]);
const ruleSchema = z
  .object({ id: idSchema, source: eventSource, action: eventAction })
  .strict();
export type EventRule = z.infer<typeof ruleSchema>;

const commonAsset = {
  version: z.literal(1),
  id: idSchema,
  name,
  revision: z.number().int().positive(),
};
const meshSchema = z
  .object({
    ...commonAsset,
    kind: z.literal("mesh"),
    source: z.discriminatedUnion("type", [
      z
        .object({
          type: z.literal("primitive"),
          shape: z.enum(["box", "sphere", "cylinder", "plane"]),
        })
        .strict(),
      z
        .object({
          type: z.literal("resource"),
          resourceId: idSchema,
          // Stable child-index path inside immutable GLB bytes, not an authored node identity.
          part: z
            .array(z.number().int().nonnegative())
            .min(1)
            .max(64)
            .optional(),
        })
        .strict(),
    ]),
    material: z
      .object({
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        roughness: z.number().finite().min(0).max(1).optional(),
        metalness: z.number().finite().min(0).max(1).optional(),
        textureResourceId: idSchema.optional(),
      })
      .strict(),
  })
  .strict();
const assemblySchema = z
  .object({
    ...commonAsset,
    kind: z.literal("assembly"),
    nodes: z.array(nodeSchema),
    rig: rigSchema.optional(),
    clips: z.array(clipSchema),
    rules: z.array(ruleSchema),
  })
  .strict();
export const assetSchema = z.discriminatedUnion("kind", [
  meshSchema,
  assemblySchema,
]);
export type AssetDefinition = z.infer<typeof assetSchema>;
export type AssemblyAsset = Extract<AssetDefinition, { kind: "assembly" }>;
export const resourceSchema = z
  .object({
    id: idSchema,
    name,
    mimeType: z.string().min(1),
    byteLength: z.number().int().nonnegative(),
  })
  .strict();
export type ResourceRecord = z.infer<typeof resourceSchema>;
export const instanceSchema = nodeSchema
  .extend({ overrides: z.array(overrideSchema) })
  .strict();
export type AssetInstance = z.infer<typeof instanceSchema>;
export const projectSchema = z
  .object({
    version: z.literal(1),
    id: idSchema,
    name,
    assets: z.array(assetSchema),
    resources: z.array(resourceSchema),
    instances: z.array(instanceSchema),
    library: z
      .object({
        folders: z.array(
          z
            .object({ id: idSchema, name, parentId: idSchema.nullable() })
            .strict(),
        ),
        assetFolders: z.record(idSchema, idSchema.nullable()),
      })
      .strict()
      .optional(),
  })
  .strict();
export type ProjectDocument = z.infer<typeof projectSchema>;
export const createProject = (
  id = "project-1",
  projectName = "Untitled project",
): ProjectDocument => ({
  version: 1,
  id,
  name: projectName,
  assets: [],
  resources: [],
  instances: [],
});

export interface EditorSessionState {
  selectedInstanceId: string | null;
  selectedTarget: TargetAddress | null;
  activeAssetId: string | null;
  activeClipId: string | null;
  mode: "scene" | "structure" | "pose" | "animation";
}
export const createEditorSession = (): EditorSessionState => ({
  selectedInstanceId: null,
  selectedTarget: null,
  activeAssetId: null,
  activeClipId: null,
  mode: "scene",
});
/** Derived state is never serialized with an authored document. */
export interface RuntimeInstanceState {
  activeClipId: string | null;
  time: number;
  playing: boolean;
  poses: Map<string, Transform>;
}
export const createRuntimeInstance = (): RuntimeInstanceState => ({
  activeClipId: null,
  time: 0,
  playing: false,
  poses: new Map(),
});
