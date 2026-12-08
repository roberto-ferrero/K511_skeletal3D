import { describe, expect, it, vi } from "vitest";
import {
  Mesh,
  Texture,
  TextureLoader,
  SRGBColorSpace,
  DoubleSide,
  MeshStandardMaterial,
} from "three";
import {
  cloneModel,
  decodeGlb,
  disposeInstanceModel,
  inspectGlb,
} from "@k511/three";
import {
  SPECULAR_GLOSSINESS as extension,
  SpecularGlossinessMaterial,
} from "../packages/editor3d-three/src/specularGlossiness";
import { glbFixture } from "./glbFixture";

const fixture = (
  value: Record<string, unknown> = {},
  material: Record<string, unknown> = {},
  textures = false,
) =>
  glbFixture((doc) => {
    doc.extensionsUsed = [extension, "KHR_texture_transform"];
    doc.extensionsRequired = [extension];
    doc.materials = [
      {
        // A different MR fallback must not replace the richer SG material or start competing map loads.
        pbrMetallicRoughness: {
          baseColorFactor: [0, 1, 0, 1],
          metallicFactor: 1,
          roughnessFactor: 0.9,
          ...(textures ? { baseColorTexture: { index: 0 } } : {}),
        },
        extensions: { [extension]: value },
        ...material,
      },
    ];
  }, textures);
const materialOf = (root: { getObjectByName: (name: string) => unknown }) =>
  (root.getObjectByName("Part_A") as Mesh)
    .material as SpecularGlossinessMaterial;

describe("legacy specular/glossiness GLB materials", () => {
  it("uses SG factors over the MR fallback and retains alpha, normals and sidedness settings", async () => {
    const model = await decodeGlb(
      fixture(
        {
          diffuseFactor: [0.2, 0.4, 0.6, 0.3],
          specularFactor: [0.1, 0.3, 0.5],
          glossinessFactor: 0.8,
        },
        { alphaMode: "BLEND", doubleSided: true },
      ),
    );
    const material = materialOf(model.scene);
    expect(material).toBeInstanceOf(SpecularGlossinessMaterial);
    expect(material.color.toArray()).toEqual([0.2, 0.4, 0.6]);
    expect(material.specular.toArray()).toEqual([0.1, 0.3, 0.5]);
    expect(material.glossiness).toBe(0.8);
    expect(material.roughness).toBeCloseTo(0.2);
    expect(material.metalness).toBe(0);
    expect(material.opacity).toBe(0.3);
    expect(material.transparent).toBe(true);
    expect(material.depthWrite).toBe(false);
    expect(material.side).toBe(DoubleSide);
    const a = cloneModel(model.scene),
      b = cloneModel(model.scene);
    const ma = materialOf(a),
      mb = materialOf(b);
    expect(ma).toBeInstanceOf(SpecularGlossinessMaterial);
    expect(ma.glossiness).toBe(0.8);
    ma.specular.setRGB(0.9, 0.9, 0.9);
    ma.color.setRGB(1, 0, 0);
    expect(mb.specular.toArray()).toEqual([0.1, 0.3, 0.5]);
    expect(material.color.toArray()).toEqual([0.2, 0.4, 0.6]);
    expect(ma.customProgramCacheKey()).not.toEqual(
      new MeshStandardMaterial().customProgramCacheKey(),
    );
    disposeInstanceModel(a);
    disposeInstanceModel(b);
    model.dispose();
  });
  it("uses specified defaults and preserves alpha-mask behavior", async () => {
    const model = await decodeGlb(
      fixture({}, { alphaMode: "MASK", alphaCutoff: 0.25 }),
    );
    const m = materialOf(model.scene);
    expect(m.color.toArray()).toEqual([1, 1, 1]);
    expect(m.specular.toArray()).toEqual([1, 1, 1]);
    expect(m.glossiness).toBe(1);
    expect(m.alphaTest).toBe(0.25);
    model.dispose();
  });
  it("retains texture transforms/channels, sRGB specular color, normal/AO maps and shared texture lifetime", async () => {
    const textures: Texture[] = [];
    const load = vi
      .spyOn(TextureLoader.prototype, "load")
      .mockImplementation((_url, onLoad) => {
        const texture = new Texture();
        textures.push(texture);
        queueMicrotask(() => onLoad?.(texture));
        return texture;
      });
    try {
      const model = await decodeGlb(
        fixture(
          {
            diffuseTexture: { index: 0 },
            specularGlossinessTexture: {
              index: 0,
              extensions: {
                KHR_texture_transform: {
                  offset: [0.2, 0.3],
                  scale: [2, 3],
                  texCoord: 1,
                },
              },
            },
          },
          {
            normalTexture: { index: 0, scale: 0.6 },
            occlusionTexture: { index: 0, strength: 0.4 },
          },
          true,
        ),
      );
      const m = materialOf(model.scene);
      expect(m.map!.colorSpace).toBe(SRGBColorSpace);
      expect(m.roughnessMap!.colorSpace).toBe(SRGBColorSpace);
      expect(m.roughnessMap!.channel).toBe(1);
      expect(m.roughnessMap!.offset.toArray()).toEqual([0.2, 0.3]);
      expect(m.roughnessMap!.repeat.toArray()).toEqual([2, 3]);
      expect(m.normalMap).not.toBeNull();
      // GLTFLoader flips normal Y for this fixture without explicit tangents.
      expect(m.normalScale.toArray()).toEqual([0.6, -0.6]);
      expect(m.aoMapIntensity).toBe(0.4);
      const clone = cloneModel(model.scene),
        other = materialOf(clone);
      expect(other.roughnessMap).toBe(m.roughnessMap);
      const release = vi.spyOn(m.roughnessMap!, "dispose");
      disposeInstanceModel(clone);
      expect(release).not.toHaveBeenCalled();
      model.dispose();
      expect(release).toHaveBeenCalledOnce();
    } finally {
      load.mockRestore();
    }
  });
  it.each([
    { diffuseFactor: [1, 1, 1] },
    { specularFactor: [2, 0, 0] },
    { glossinessFactor: -1 },
    { diffuseTexture: { index: 99 } },
  ])("rejects malformed material data %j", (value) => {
    expect(() => inspectGlb(fixture(value))).toThrow(
      expect.objectContaining({ code: "invalidGlb" }),
    );
  });
  it("rejects conflicting material workflows instead of silently ignoring SG", () => {
    expect(() =>
      inspectGlb(
        fixture(
          {},
          { extensions: { [extension]: {}, KHR_materials_unlit: {} } },
        ),
      ),
    ).toThrow(expect.objectContaining({ code: "unsupportedFeature" }));
  });
});
