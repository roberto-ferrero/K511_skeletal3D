import {
  assetSchema,
  type AssetDefinition,
  type AnimationClip,
  type ImportedClip,
} from "./model";

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export type AssetClip = AnimationClip | ImportedClip;
export type AssetClipEntry = {
  id: string;
  name: string;
  clip?: AssetClip;
  error?: string;
  sourceIndex?: number;
};
export function importedResource(asset: AssetDefinition): string | null {
  return asset.kind === "assembly"
    ? (asset.importedModel?.resourceId ?? null)
    : null;
}
export function isImportedClip(clip: AssetClip): clip is ImportedClip {
  return "bindings" in clip;
}

/** Source entries are read-only views of immutable GLB bytes; edits overlay stable IDs. */
export function assetAnimations(
  asset: AssetDefinition,
  sources: readonly AssetClipEntry[] = [],
): AssetClipEntry[] {
  if (asset.kind !== "assembly") return [];
  if (!importedResource(asset))
    return (asset.clips ?? []).map((clip) => ({
      id: clip.id,
      name: clip.name,
      clip,
    }));

  const overrides = new Map(
    (asset.importedClips ?? []).map((clip) => [clip.id, clip]),
  );
  const hidden = new Set(asset.hiddenImportedClips ?? []);
  const sourceIds = new Set(sources.map((entry) => entry.id));
  return [
    ...sources
      .filter(
        (entry) =>
          entry.sourceIndex === undefined || !hidden.has(entry.sourceIndex),
      )
      .map((entry) => {
        const clip = overrides.get(entry.id);
        return clip
          ? { ...entry, name: clip.name, clip, error: undefined }
          : entry;
      }),
    ...(asset.importedClips ?? [])
      .filter(
        (clip) =>
          !sourceIds.has(clip.id) &&
          !(
            /^glb-clip-(\d+)$/.test(clip.id) &&
            hidden.has(Number(clip.id.slice(9)))
          ),
      )
      .map((clip) => ({ id: clip.id, name: clip.name, clip })),
  ];
}
export function animationName(
  entries: readonly AssetClipEntry[],
  input: string,
  exceptId?: string,
): string {
  const name = input.trim();
  if (
    !name ||
    name.length > 160 ||
    entries.some(
      (entry) =>
        entry.id !== exceptId &&
        entry.name.trim().toLowerCase() === name.toLowerCase(),
    )
  )
    throw new Error("animation.invalidName");
  return name;
}
export function suggestAnimationName(
  entries: readonly AssetClipEntry[],
  base: string,
): string {
  const prefix = base.slice(0, 150).trim() || "Animation";
  let name = prefix,
    index = 2;
  while (
    entries.some(
      (entry) => entry.name.trim().toLowerCase() === name.toLowerCase(),
    )
  )
    name = prefix + " " + index++;
  return name;
}
export function emptyAnimation(
  asset: AssetDefinition,
  id: string,
  name: string,
): AssetClip {
  if (asset.kind !== "assembly") throw new Error("animation.meshScope");
  const common = {
    id,
    name,
    sheetId: "clip",
    timeline: {
      definitionVersion: "0.4.0" as const,
      revisionHistory: [],
      sheetsById: {
        clip: {
          staticOverrides: { byObject: {} },
          sequence: {
            type: "PositionalSequence",
            length: 1,
            subUnitsPerUnit: 30,
            tracksByObject: {},
          },
        },
      },
    },
  };
  const resourceId = importedResource(asset);
  return resourceId
    ? { ...common, version: 1, sourceIndex: null, resourceId, bindings: [] }
    : { ...common, targets: [] };
}
function upsert<T extends AssetClip>(clips: readonly T[], clip: T): T[] {
  const copy = clone(clip);
  return clips.some((item) => item.id === clip.id)
    ? clips.map((item) => (item.id === clip.id ? copy : item))
    : [...clips, copy];
}
export function putAnimation(
  asset: AssetDefinition,
  clip: AssetClip,
): AssetDefinition {
  if (asset.kind !== "assembly") throw new Error("animation.meshScope");
  if (isImportedClip(clip)) {
    if (
      asset.kind !== "assembly" ||
      importedResource(asset) !== clip.resourceId
    )
      throw new Error("animation.incompatible");
    return assetSchema.parse({
      ...asset,
      importedClips: upsert(asset.importedClips ?? [], clip),
    });
  }
  if (importedResource(asset)) throw new Error("animation.incompatible");
  return assetSchema.parse({
    ...asset,
    clips: upsert(asset.clips ?? [], clip),
  });
}
export type AnimationCollectionEdit =
  | { type: "create"; id: string; name: string }
  | { type: "duplicate"; id: string; newId: string; name: string }
  | { type: "rename"; id: string; name: string }
  | { type: "delete"; id: string };
export function editAnimationCollection(
  asset: AssetDefinition,
  entries: readonly AssetClipEntry[],
  edit: AnimationCollectionEdit,
): AssetDefinition {
  if (asset.kind !== "assembly") throw new Error("animation.meshScope");
  if (edit.type === "create" || edit.type === "duplicate") {
    const id = edit.type === "create" ? edit.id : edit.newId;
    if (
      entries.some((entry) => entry.id === id) ||
      (importedResource(asset) && id.startsWith("glb-clip-"))
    )
      throw new Error("animation.invalidId");
    const name = animationName(entries, edit.name);
    if (edit.type === "create")
      return putAnimation(asset, emptyAnimation(asset, id, name));
    const original = entries.find((entry) => entry.id === edit.id)?.clip;
    if (!original) throw new Error("animation.unsupported");
    const copy = clone(original);
    copy.id = id;
    copy.name = name;
    copy.timeline.revisionHistory = [];
    return putAnimation(asset, copy);
  }
  const entry = entries.find((entry) => entry.id === edit.id);
  if (!entry) throw new Error("animation.missingClip");
  if (edit.type === "rename") {
    if (!entry.clip) throw new Error("animation.unsupported");
    return putAnimation(asset, {
      ...entry.clip,
      name: animationName(entries, edit.name, entry.id),
    });
  }
  if (asset.kind === "assembly" && importedResource(asset)) {
    const sourceIndex =
      entry.sourceIndex ??
      (/^glb-clip-(\d+)$/.test(entry.id)
        ? Number(entry.id.slice(9))
        : undefined);
    return assetSchema.parse({
      ...asset,
      importedClips: (asset.importedClips ?? []).filter(
        (c) => c.id !== entry.id,
      ),
      hiddenImportedClips: [
        ...new Set([
          ...(asset.hiddenImportedClips ?? []),
          ...(sourceIndex === undefined ? [] : [sourceIndex]),
        ]),
      ],
    });
  }
  return assetSchema.parse({
    ...asset,
    clips: (asset.clips ?? []).filter((c) => c.id !== entry.id),
  });
}
