import { applyImportedOverrides } from "./importedComponents";
import type { InstancePose } from "./instanceClip";
import { ImportedAnimation, type ImportedNodePose } from "./importedAnimation";
import {
  emptyRigPose,
  evaluateRig,
  rebaseRigBindings,
  rigPieceLocalTransforms,
  type RigPose,
} from "./rigMath";
import { representableTransform } from "./assemblyComposition";
import { RigSkins } from "./rigSkin";
import { readObjectTransform } from "./transformMath";
import {
  Box3,
  Color,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Raycaster,
  SkinnedMesh,
  type Line,
} from "three";
import { pathLine } from "./pathView";
import {
  parseProject,
  editableProperty,
  type PropertyOverride,
  instanceMaterialColor,
  isRootMaterialColorOverride,
  targetKey,
  type AssetDefinition,
  type AssemblyAsset,
  type ProjectDocument,
  type TargetAddress,
} from "@k511/core";
import { threePoseAdapter } from "./index";
import {
  cloneModel,
  disposeInstanceModel,
  type ResourceModels,
} from "./resourceModels";
import { PrimitiveGeometryPool } from "./primitiveGeometry";
import { resourcePart } from "./assemblyComposition";

export interface SceneTarget {
  instanceId: string;
  address: TargetAddress;
}
export interface RenderDiagnostic {
  instanceId: string;
  feature: "resource" | "part" | "texture" | "override" | "rig";
}
export const sceneTargetKey = ({ instanceId, address }: SceneTarget) =>
  JSON.stringify([instanceId, targetKey(address)]);
export function isWorldVisible(object: Object3D): boolean {
  for (let current: Object3D | null = object; current; current = current.parent)
    if (!current.visible) return false;
  return true;
}
/** Owns a render tree. Asset content is below an explicit, editable placement root. */
export class SceneGraph {
  readonly root = new Group();
  readonly placements = new Map<string, Group>();
  private posedPlacements = new Set<string>();
  private authoredPlacements = new Map<
    string,
    import("@k511/core").Transform
  >();
  readonly targets = new Map<string, Object3D>();
  readonly diagnostics: RenderDiagnostic[] = [];
  private meshes: Mesh[] = [];
  private imported = new Map<
    string,
    { instanceId: string; animation: ImportedAnimation }
  >();
  private rigs = new Map<
    string,
    {
      instanceId: string;
      path: string[];
      asset: AssemblyAsset;
      nodes: Map<string, Group>;
      bones: Map<string, Group>;
      controls: Map<string, Group>;
      skins: RigSkins;
      rest?: AssemblyAsset;
    }
  >();
  private identities = new WeakMap<Object3D, SceneTarget>();
  private readonly geometry = new PrimitiveGeometryPool();
  private readonly signatures = new Map<string, string>();
  private readonly leases = new Map<string, () => void>();
  private readonly baseColors = new WeakMap<Material, Color>();
  private readonly appliedColors = new Map<string, string | undefined>();
  private disposed = false;
  /** Path curves are guides: shown while editing, hidden while testing. */
  private pathsVisible = true;
  private pathLines = new Set<Line>();
  setPathsVisible(visible: boolean) {
    this.pathsVisible = visible;
    for (const line of this.pathLines) line.visible = visible;
  }
  constructor(
    document: ProjectDocument,
    private readonly models?: ResourceModels,
  ) {
    this.root.name = "K511 scene";
    this.sync(document);
  }
  lookup(target: SceneTarget) {
    return this.targets.get(sceneTargetKey(target));
  }
  private register(object: Object3D, target: SceneTarget) {
    this.targets.set(sceneTargetKey(target), object);
    this.identities.set(object, target);
  }
  sync(input: ProjectDocument) {
    if (this.disposed) throw new Error("SceneGraph has been disposed");
    const document = parseProject(input);
    this.authoredPlacements = new Map(
      document.instances.map((i) => [i.id, i.transform]),
    );
    const assets = new Map(document.assets.map((asset) => [asset.id, asset]));
    const resources = new Set<string>(),
      visited = new Set<string>();
    const collect = (id: string) => {
      if (visited.has(id)) return;
      visited.add(id);
      const asset = assets.get(id)!;
      if (asset.kind === "path") return;
      if (asset.kind === "mesh") {
        if (asset.source.type === "resource")
          resources.add(asset.source.resourceId);
        for (const element of asset.elements ?? [])
          if (element.source.type === "resource")
            resources.add(element.source.resourceId);
      } else {
        if (asset.importedModel) resources.add(asset.importedModel.resourceId);
        asset.nodes.forEach((node) => collect(node.assetId));
      }
    };
    document.instances.forEach((instance) => collect(instance.assetId));
    for (const id of resources)
      if (this.models && !this.leases.has(id))
        this.leases.set(id, this.models.retain(id));
    const fingerprints = new Map<string, string>();
    const fingerprint = (id: string): string => {
      if (fingerprints.has(id)) return fingerprints.get(id)!;
      const asset = assets.get(id)!;
      const dependency =
        asset.kind === "assembly"
          ? asset.nodes.map((node) => fingerprint(node.assetId))
          : asset.kind === "path"
            ? []
            : asset.source.type === "resource"
              ? [
                  this.models?.revision(asset.source.resourceId),
                  document.resources.find(
                    (resource) =>
                      asset.source.type === "resource" &&
                      resource.id === asset.source.resourceId,
                  ),
                ]
              : [];
      const result = JSON.stringify([asset, dependency, this.models?.version]);
      fingerprints.set(id, result);
      return result;
    };
    // Detach scene placements first; disposing an owner's content must not dispose a child placement.
    for (const placement of this.placements.values())
      placement.removeFromParent();
    const ids = new Set(document.instances.map((instance) => instance.id));
    for (const id of this.placements.keys()) if (!ids.has(id)) this.remove(id);
    for (const instance of document.instances) {
      const signature = JSON.stringify([
        fingerprint(instance.assetId),
        instance.overrides.filter(
          (override) => !isRootMaterialColorOverride(override),
        ),
      ]);
      if (this.signatures.get(instance.id) !== signature) {
        this.remove(instance.id);
        const placement = new Group();
        this.placements.set(instance.id, placement);
        this.signatures.set(instance.id, signature);
        this.register(placement, {
          instanceId: instance.id,
          address: { kind: "root", occurrenceIds: [] },
        });
        this.content(
          assets.get(instance.assetId)!,
          assets,
          placement,
          instance.id,
          [],
        );
        this.applyOverrides(
          assets,
          instance.assetId,
          instance.overrides.filter(
            (item) => !isRootMaterialColorOverride(item),
          ),
          instance.id,
          [],
        );
      }
      const placement = this.placements.get(instance.id)!;
      placement.name = instance.name;
      placement.visible = instance.visible;
      threePoseAdapter.applyTransform(placement, instance.transform);
      const color = instanceMaterialColor(instance);
      if (
        !this.appliedColors.has(instance.id) ||
        this.appliedColors.get(instance.id) !== color
      ) {
        placement.traverse((object) => {
          if (!(object instanceof Mesh)) return;
          for (const material of Array.isArray(object.material)
            ? object.material
            : [object.material]) {
            const value = material as Material & { color?: Color };
            if (!value.color) continue;
            if (!this.baseColors.has(material))
              this.baseColors.set(material, value.color.clone());
            if (color) value.color.set(color);
            else value.color.copy(this.baseColors.get(material)!);
          }
        });
        this.appliedColors.set(instance.id, color);
      }
    }
    for (const instance of document.instances)
      (instance.parentId
        ? this.placements.get(instance.parentId)!
        : this.root
      ).add(this.placements.get(instance.id)!);
    for (const entry of this.rigs.values()) {
      if (!entry.rest)
        entry.rest = rebaseRigBindings({
          ...entry.asset,
          nodes: entry.asset.nodes.map((n) => ({
            ...n,
            transform: readObjectTransform(entry.nodes.get(n.id)!),
          })),
        });
    }
    this.geometry.sweep(new Set(this.meshes.map((mesh) => mesh.geometry)));
    for (const [id, release] of this.leases)
      if (!resources.has(id)) {
        release();
        this.leases.delete(id);
      }
    this.root.updateMatrixWorld(true);
  }
  private content(
    asset: AssetDefinition,
    assets: Map<string, AssetDefinition>,
    parent: Group,
    instanceId: string,
    path: string[],
    importedOverrides: readonly import("@k511/core").ImportedComponentOverride[] = [],
  ) {
    // Identity content root prevents an instance placement from being applied twice.
    const content = new Group();
    content.name = asset.name;
    parent.add(content);
    if (asset.kind === "assembly" && asset.importedModel) {
      this.content(
        {
          version: 1,
          revision: asset.revision,
          id: asset.id,
          name: asset.name,
          kind: "mesh",
          source: {
            type: "resource",
            resourceId: asset.importedModel.resourceId,
          },
          material: { color: "#ffffff" },
        },
        assets,
        content,
        instanceId,
        path,
        asset.importedModel.overrides,
      );
    }
    if (asset.kind === "path") {
      const line = pathLine(asset);
      line.visible = this.pathsVisible;
      this.pathLines.add(line);
      this.identities.set(line, {
        instanceId,
        address: { kind: "root", occurrenceIds: [...path] },
      });
      content.add(line);
      return;
    }
    if (asset.kind === "mesh") {
      if (asset.elements) {
        for (const element of asset.elements) {
          const placement = new Group();
          threePoseAdapter.applyTransform(placement, element.transform);
          placement.visible = element.visible;
          content.add(placement);
          this.content(
            {
              version: 1,
              revision: asset.revision,
              kind: "mesh",
              id: element.id,
              name: element.name,
              source: element.source,
              material: element.material,
              ...(element.overrideMaterial === undefined
                ? {}
                : { overrideMaterial: element.overrideMaterial }),
            },
            assets,
            placement,
            instanceId,
            path,
          );
        }
        return;
      }
      if (asset.source.type === "resource") {
        const model = this.models?.get(asset.source.resourceId);
        if (model) {
          let clone: Object3D | undefined;
          if (asset.source.part) {
            try {
              clone = cloneModel(resourcePart(model, asset.source.part), false);
              clone.position.set(0, 0, 0);
              clone.quaternion.identity();
              clone.scale.set(1, 1, 1);
              clone.matrixAutoUpdate = true;
              clone.updateMatrix();
              clone.visible = true;
            } catch {
              this.diagnostics.push({ instanceId, feature: "part" });
            }
          } else clone = cloneModel(model);
          if (clone) {
            applyImportedOverrides(clone, importedOverrides);
            content.add(clone);
            if (!asset.source.part)
              this.imported.set(JSON.stringify([instanceId, path]), {
                instanceId,
                animation: new ImportedAnimation(clone),
              });

            clone.traverse((object) => {
              if (object instanceof Mesh) {
                if (asset.overrideMaterial) {
                  for (const material of Array.isArray(object.material)
                    ? object.material
                    : [object.material]) {
                    const surface = material as MeshStandardMaterial;
                    surface.color?.set(asset.material.color);
                    if (asset.material.roughness !== undefined)
                      surface.roughness = asset.material.roughness;
                    if (asset.material.metalness !== undefined)
                      surface.metalness = asset.material.metalness;
                  }
                }
                this.meshes.push(object);
                this.identities.set(object, {
                  instanceId,
                  address: { kind: "root", occurrenceIds: [...path] },
                });
              }
            });
            return;
          }
        }
      }
      const unsupported = asset.source.type === "resource";
      const geometry = this.geometry.get(
        asset.source.type === "primitive" ? asset.source.shape : "box",
      );
      if (unsupported)
        this.diagnostics.push({ instanceId, feature: "resource" });
      if (asset.material.textureResourceId)
        this.diagnostics.push({ instanceId, feature: "texture" });
      const material = new MeshStandardMaterial({
        color: unsupported ? "#f59e42" : asset.material.color,
        roughness: asset.material.roughness ?? 0.65,
        metalness: asset.material.metalness ?? 0.05,
        wireframe: unsupported,
        side: DoubleSide,
      });
      const mesh = new Mesh(geometry, material);
      mesh.name = asset.name;

      this.meshes.push(mesh);
      // Picking returns the occurrence root; callers can select its owning scene instance.
      this.identities.set(mesh, {
        instanceId,
        address: { kind: "root", occurrenceIds: [...path] },
      });
      content.add(mesh);
      return;
    }
    const nodes = new Map<string, Group>();
    for (const node of asset.nodes) {
      const placement = new Group();
      placement.name = node.name;
      placement.visible = node.visible;
      threePoseAdapter.applyTransform(placement, node.transform);
      nodes.set(node.id, placement);
      this.register(placement, {
        instanceId,
        address: { kind: "node", occurrenceIds: [...path], id: node.id },
      });
      this.targets.set(
        sceneTargetKey({
          instanceId,
          address: { kind: "root", occurrenceIds: [...path, node.id] },
        }),
        placement,
      );
      this.content(assets.get(node.assetId)!, assets, placement, instanceId, [
        ...path,
        node.id,
      ]);
      this.applyOverrides(
        assets,
        node.assetId,
        node.overrides ?? [],
        instanceId,
        [...path, node.id],
      );
    }
    for (const node of asset.nodes)
      (node.parentId ? nodes.get(node.parentId)! : content).add(
        nodes.get(node.id)!,
      );
    if (asset.rig) {
      const bones = new Map<string, Group>(),
        controls = new Map<string, Group>();
      const rest = evaluateRig(asset.rig, emptyRigPose(), false);
      for (const bone of asset.rig.bones) {
        const object = new Group();
        object.name = bone.name;
        threePoseAdapter.applyTransform(
          object,
          representableTransform(rest.bones.get(bone.id)!),
        );
        content.add(object);
        bones.set(bone.id, object);
        this.register(object, {
          instanceId,
          address: { kind: "bone", occurrenceIds: [...path], id: bone.id },
        });
      }
      for (const control of asset.rig.controls) {
        const object = new Group();
        object.name = control.name;
        threePoseAdapter.applyTransform(object, control.transform);
        content.add(object);
        controls.set(control.id, object);
        this.register(object, {
          instanceId,
          address: {
            kind: "control",
            occurrenceIds: [...path],
            id: control.id,
          },
        });
      }
      const skins = new RigSkins();
      skins.sync(asset, (id) => nodes.get(id));
      this.rigs.set(JSON.stringify([instanceId, path]), {
        instanceId,
        path: [...path],
        asset,
        nodes,
        bones,
        controls,
        skins,
      });
    }
  }

  private applyOverrides(
    assets: Map<string, AssetDefinition>,
    assetId: string,
    overrides: PropertyOverride[],
    instanceId: string,
    scope: string[],
  ) {
    for (const override of overrides) {
      const property = editableProperty(
        [...assets.values()],
        assetId,
        override,
      );
      if (!property) {
        this.diagnostics.push({ instanceId, feature: "override" });
        continue;
      }
      const object = this.lookup({
        instanceId,
        address: {
          ...override.target,
          occurrenceIds: [...scope, ...override.target.occurrenceIds],
        },
      });
      if (!object) continue;
      if (property === "visible") object.visible = override.value as boolean;
      else if (property === "position" || property === "scale")
        object[property].fromArray(override.value as number[]);
      else if (property === "rotation")
        object.quaternion.fromArray(override.value as number[]);
      else
        object.children[0]?.traverse((child) => {
          if (!(child instanceof Mesh)) return;
          for (const material of Array.isArray(child.material)
            ? child.material
            : [child.material]) {
            const value = material as Material & {
              color?: Color;
              roughness?: number;
              metalness?: number;
            };
            if (property === "color")
              value.color?.set(override.value as string);
            else if (property === "roughness" || property === "metalness") {
              if (typeof value[property] === "number")
                value[property] = override.value as number;
            }
          }
        });
    }
  }
  /** Runtime pose belongs to one occurrence, never to the authored asset or sibling copies. */
  setRigPose(
    instanceId: string,
    occurrenceIds: string[],
    pose: RigPose | null,
  ) {
    const entry = this.rigs.get(JSON.stringify([instanceId, occurrenceIds]));
    if (!entry?.rest?.rig) throw new Error("Rig occurrence no longer exists");
    const evaluated = evaluateRig(
      entry.rest.rig,
      pose ?? emptyRigPose(),
      pose !== null,
    );
    const transforms = rigPieceLocalTransforms(
      entry.rest,
      pose ?? emptyRigPose(),
      pose !== null,
    );
    for (const [id, transform] of transforms)
      threePoseAdapter.applyTransform(entry.nodes.get(id)!, transform);
    for (const [id, matrix] of evaluated.bones)
      threePoseAdapter.applyTransform(
        entry.bones.get(id)!,
        representableTransform(matrix),
      );
    for (const [id, position] of evaluated.controls)
      entry.controls.get(id)!.position.copy(position);
    entry.skins.pose(entry.asset, pose ? evaluated.bones : null);
    this.root.updateMatrixWorld(true);
    return evaluated;
  }
  applyInstancePoses(poses: readonly InstancePose[] | null) {
    for (const id of this.posedPlacements) {
      const object = this.placements.get(id),
        transform = this.authoredPlacements.get(id);
      if (object && transform)
        threePoseAdapter.applyTransform(object, transform);
    }
    this.posedPlacements = new Set(poses?.map((p) => p.instanceId) ?? []);
    for (const pose of poses ?? []) {
      const object = this.placements.get(pose.instanceId);
      if (object) threePoseAdapter.applyTransform(object, pose.transform);
    }
    this.root.updateMatrixWorld(true);
  }
  private nestedRigs = new Set<string>();
  private nestedImported = new Set<string>();
  private nestedNodes = new Map<Object3D, import("@k511/core").Transform>();
  /** Pose nested occurrences from scheduled child clips; null restores them. */
  applyNested(poses: readonly import("./nestedPlayback").NestedPose[] | null) {
    for (const key of this.nestedImported)
      this.imported.get(key)?.animation.sample(null);
    for (const [object, transform] of this.nestedNodes)
      threePoseAdapter.applyTransform(object, transform);
    for (const key of this.nestedRigs) {
      const [instanceId, path] = JSON.parse(key) as [string, string[]];
      if (this.rigs.get(key)?.rest?.rig)
        this.setRigPose(instanceId, path, null);
    }
    this.nestedRigs.clear();
    this.nestedImported.clear();
    this.nestedNodes.clear();
    for (const pose of poses ?? []) {
      if (pose.kind === "rig") continue;
      if (pose.kind === "nodes") {
        for (const item of pose.poses) {
          const object = this.lookup({
            instanceId: pose.instanceId,
            address: { kind: "node", occurrenceIds: pose.path, id: item.id },
          });
          if (!object) continue;
          if (!this.nestedNodes.has(object))
            this.nestedNodes.set(object, readObjectTransform(object));
          threePoseAdapter.applyTransform(object, item.transform);
        }
        continue;
      }
      const key = JSON.stringify([pose.instanceId, pose.path]),
        animation = this.imported.get(key)?.animation;
      if (!animation) continue;
      this.nestedImported.add(key);
      if (pose.kind === "imported") animation.applyPose(pose.poses);
      else if (animation.root.animations[pose.index])
        animation.sample(pose.index, pose.time);
    }
    // Rig poses go last: bound pieces are placed by their bones.
    for (const pose of poses ?? []) {
      if (pose.kind !== "rig") continue;
      const key = JSON.stringify([pose.instanceId, pose.path]);
      if (!this.rigs.get(key)?.rest?.rig) continue;
      this.setRigPose(pose.instanceId, pose.path, pose.pose);
      this.nestedRigs.add(key);
    }
    this.root.updateMatrixWorld(true);
  }
  importedRoot(instanceId: string) {
    return this.imported.get(JSON.stringify([instanceId, []]))?.animation.root;
  }
  refreshImported(instanceId: string) {
    this.imported
      .get(JSON.stringify([instanceId, []]))
      ?.animation.updateBounds();
  }
  applyImportedPose(instanceId: string, poses: ImportedNodePose[] | null) {
    this.imported
      .get(JSON.stringify([instanceId, []]))
      ?.animation.applyPose(poses);
  }
  sampleImportedClip(
    instanceId: string,
    path: string[],
    clipIndex: number | null,
    time = 0,
  ) {
    const entry = this.imported.get(JSON.stringify([instanceId, path]));
    if (!entry) return false;
    entry.animation.sample(clipIndex, time);
    return true;
  }
  pick(raycaster: Raycaster): SceneTarget | null {
    this.root.updateWorldMatrix(true, true);
    const threshold = raycaster.params.Line.threshold;
    raycaster.params.Line.threshold = 0.08;
    const hits = raycaster.intersectObjects(
      [...this.meshes, ...this.pathLines].filter(isWorldVisible),
      false,
    );
    raycaster.params.Line.threshold = threshold;
    const identity = hits[0] && this.identities.get(hits[0].object);
    return identity
      ? {
          instanceId: identity.instanceId,
          address: {
            ...identity.address,
            occurrenceIds: [...identity.address.occurrenceIds],
          },
        }
      : null;
  }
  bounds(instanceId?: string): Box3 {
    this.root.updateWorldMatrix(true, true);
    const root = instanceId ? this.placements.get(instanceId) : this.root;
    const bounds = new Box3();
    root?.traverse((object) => {
      if (!(object instanceof Mesh) || !isWorldVisible(object)) return;
      if (object instanceof SkinnedMesh) object.computeBoundingBox();
      else object.geometry.computeBoundingBox();
      const box =
        object instanceof SkinnedMesh
          ? object.boundingBox
          : object.geometry.boundingBox;
      if (box) bounds.union(box.clone().applyMatrix4(object.matrixWorld));
    });
    return bounds;
  }
  private remove(id: string) {
    const root = this.placements.get(id);
    if (!root) return;
    for (const [key, entry] of this.imported)
      if (entry.instanceId === id) {
        entry.animation.dispose();
        this.imported.delete(key);
      }
    disposeInstanceModel(root);
    root.removeFromParent();
    root.clear();
    this.placements.delete(id);
    for (const [key, entry] of this.rigs)
      if (entry.instanceId === id) {
        entry.skins.dispose();
        this.rigs.delete(key);
      }
    this.signatures.delete(id);
    this.appliedColors.delete(id);
    this.meshes = this.meshes.filter(
      (mesh) => this.identities.get(mesh)?.instanceId !== id,
    );
    for (const line of this.pathLines)
      if (this.identities.get(line)?.instanceId === id) {
        line.geometry.dispose();
        this.pathLines.delete(line);
      }
    for (const [key, object] of this.targets)
      if (this.identities.get(object)?.instanceId === id)
        this.targets.delete(key);
    for (let i = this.diagnostics.length - 1; i >= 0; i--)
      if (this.diagnostics[i].instanceId === id) this.diagnostics.splice(i, 1);
  }
  dispose() {
    if (this.disposed) return;
    for (const placement of this.placements.values())
      placement.removeFromParent();
    for (const id of this.placements.keys()) this.remove(id);
    this.geometry.dispose();
    for (const release of this.leases.values()) release();
    this.leases.clear();
    this.root.clear();
    this.disposed = true;
  }
}
