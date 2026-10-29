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
} from "three";
import {
  parseProject,
  editableProperty,
  type PropertyOverride,
  instanceMaterialColor,
  isRootMaterialColorOverride,
  targetKey,
  type AssetDefinition,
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
  readonly targets = new Map<string, Object3D>();
  readonly diagnostics: RenderDiagnostic[] = [];
  private meshes: Mesh[] = [];
  private identities = new WeakMap<Object3D, SceneTarget>();
  private readonly geometry = new PrimitiveGeometryPool();
  private readonly signatures = new Map<string, string>();
  private readonly leases = new Map<string, () => void>();
  private readonly baseColors = new WeakMap<Material, Color>();
  private readonly appliedColors = new Map<string, string | undefined>();
  private disposed = false;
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
    const assets = new Map(document.assets.map((asset) => [asset.id, asset]));
    const resources = new Set<string>(),
      visited = new Set<string>();
    const collect = (id: string) => {
      if (visited.has(id)) return;
      visited.add(id);
      const asset = assets.get(id)!;
      if (asset.kind === "mesh") {
        if (asset.source.type === "resource")
          resources.add(asset.source.resourceId);
      } else asset.nodes.forEach((node) => collect(node.assetId));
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
      const result = JSON.stringify([asset, dependency]);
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
  ) {
    // Identity content root prevents an instance placement from being applied twice.
    const content = new Group();
    content.name = asset.name;
    parent.add(content);
    if (asset.kind === "mesh") {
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
            content.add(clone);

            clone.traverse((object) => {
              if (object instanceof Mesh) {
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
    if (asset.rig) this.diagnostics.push({ instanceId, feature: "rig" });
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
  pick(raycaster: Raycaster): SceneTarget | null {
    this.root.updateWorldMatrix(true, true);
    const hits = raycaster.intersectObjects(
      this.meshes.filter(isWorldVisible),
      false,
    );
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
      object.geometry.computeBoundingBox();
      if (object.geometry.boundingBox)
        bounds.union(
          object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld),
        );
    });
    return bounds;
  }
  private remove(id: string) {
    const root = this.placements.get(id);
    if (!root) return;
    disposeInstanceModel(root);
    root.removeFromParent();
    root.clear();
    this.placements.delete(id);
    this.signatures.delete(id);
    this.appliedColors.delete(id);
    this.meshes = this.meshes.filter(
      (mesh) => this.identities.get(mesh)?.instanceId !== id,
    );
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
