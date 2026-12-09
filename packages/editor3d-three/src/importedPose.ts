import type { Transform } from "@k511/core";
import type { ImportedComponent } from "./importedComponents";
import type { ImportedNodePose } from "./importedAnimation";

/** Bone rotations of an imported skeleton by bone name, to paste elsewhere. */
export type ImportedPoseCopy = ReadonlyMap<string, Transform["rotation"]>;

/**
 * The other side's name of a bone: "arm.L" ↔ "arm.R", "upper_armL" ↔
 * "upper_armR", "LeftHand" ↔ "RightHand". A name without a side is its own.
 */
export function mirroredSideName(name: string): string {
  const separated = /^(.*[._ -])([LlRr])$/.exec(name);
  if (separated)
    return (
      separated[1]! +
      ({ L: "R", R: "L", l: "r", r: "l" } as const)[separated[2] as "L"]
    );
  const suffix = /^(.*[a-z0-9])([LR])$/.exec(name);
  if (suffix) return suffix[1]! + (suffix[2] === "L" ? "R" : "L");
  const word = /(Left|Right|left|right)/.exec(name);
  if (word) {
    const other = (
      { Left: "Right", Right: "Left", left: "right", right: "left" } as const
    )[word[1] as "Left"];
    return (
      name.slice(0, word.index) +
      other +
      name.slice(word.index + word[1]!.length)
    );
  }
  return name;
}

/** The current rotation of every bone, by name. */
export function copyImportedPose(
  bones: readonly ImportedComponent[],
  pose: (bone: ImportedComponent) => Transform,
): ImportedPoseCopy {
  return new Map(bones.map((bone) => [bone.name, [...pose(bone).rotation]]));
}

/**
 * Rotations to paste on these bones. Mirrored takes each bone's partner on
 * the other side and reflects the rotation across the YZ plane, as for
 * authored rigs. Bones absent from the copy are left out.
 */
export function pastedImportedRotations(
  bones: readonly ImportedComponent[],
  copy: ImportedPoseCopy,
  mirrored: boolean,
): Map<string, Transform["rotation"]> {
  const result = new Map<string, Transform["rotation"]>();
  for (const bone of bones) {
    const source = copy.get(mirrored ? mirroredSideName(bone.name) : bone.name);
    if (!source) continue;
    result.set(
      bone.id,
      mirrored ? [source[0], -source[1], -source[2], source[3]] : [...source],
    );
  }
  return result;
}

/** A component's transform as a pose for the viewport. */
export const importedNodePose = (
  component: ImportedComponent,
  transform: Transform,
): ImportedNodePose => ({
  nodePath: component.nodePath,
  position: [...transform.position],
  rotation: [...transform.rotation],
  scale: [...transform.scale],
});
