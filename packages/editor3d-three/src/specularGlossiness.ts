import {
  Color,
  MeshStandardMaterial,
  ShaderChunk,
  SRGBColorSpace,
  type MeshStandardMaterialParameters,
} from "three";
import type {
  GLTFLoaderPlugin,
  GLTFParser,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { z } from "zod";

export const SPECULAR_GLOSSINESS = "KHR_materials_pbrSpecularGlossiness";
const unit = z.number().finite().min(0).max(1);
const textureInfo = z
  .object({
    index: z.number().int().nonnegative(),
    texCoord: z.number().int().nonnegative().optional(),
  })
  .passthrough();
const schema = z
  .object({
    diffuseFactor: z.tuple([unit, unit, unit, unit]).default([1, 1, 1, 1]),
    specularFactor: z.tuple([unit, unit, unit]).default([1, 1, 1]),
    glossinessFactor: unit.default(1),
    diffuseTexture: textureInfo.optional(),
    specularGlossinessTexture: textureInfo.optional(),
  })
  .passthrough();
const materialSchema = z
  .object({
    extensions: z.record(z.unknown()).default({}),
  })
  .passthrough();

/** Validate before the loader can silently ignore a bad or competing workflow. */
export function validateSpecularGlossiness(
  json: unknown,
  reject: (code: "invalidGlb" | "unsupportedFeature", detail: string) => never,
) {
  const doc = z
    .object({
      materials: z.array(materialSchema).default([]),
      textures: z.array(z.unknown()).default([]),
    })
    .parse(json);
  for (const material of doc.materials) {
    if (!(SPECULAR_GLOSSINESS in material.extensions)) continue;
    const value = schema.parse(material.extensions[SPECULAR_GLOSSINESS]);
    for (const texture of [
      value.diffuseTexture,
      value.specularGlossinessTexture,
    ])
      if (texture && !doc.textures[texture.index])
        reject("invalidGlb", "Missing specular/glossiness texture.");
    for (const name of Object.keys(material.extensions))
      if (
        name.startsWith("KHR_materials_") &&
        name !== SPECULAR_GLOSSINESS &&
        name !== "KHR_materials_emissive_strength"
      )
        reject(
          "unsupportedFeature",
          "Specular/glossiness combined with " + name,
        );
  }
}

/**
 * r175 compatibility material. Keep the standard skinning, UV, lighting and
 * alpha pipeline, replacing only the BRDF inputs defined by the glTF extension.
 * roughnessMap carries the original sRGB RGB-specular / linear A-gloss texture.
 */
export class SpecularGlossinessMaterial extends MeshStandardMaterial {
  specular = new Color(1, 1, 1);
  glossiness = 1;
  constructor(
    parameters: MeshStandardMaterialParameters & {
      specular?: Color;
      glossiness?: number;
    } = {},
  ) {
    super();
    this.setValues(parameters);
  }
  override copy(source: MeshStandardMaterial): this {
    super.copy(source);
    if (source instanceof SpecularGlossinessMaterial) {
      this.specular.copy(source.specular);
      this.glossiness = source.glossiness;
    }
    return this;
  }
  override customProgramCacheKey() {
    return "k511-specular-glossiness-r175-v1";
  }
  override onBeforeCompile(
    shader: Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],
  ) {
    shader.uniforms.k511Specular = { value: this.specular };
    shader.uniforms.k511Glossiness = { value: this.glossiness };
    shader.fragmentShader =
      `
uniform vec3 k511Specular;
uniform float k511Glossiness;
` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `
vec3 k511SpecularFactor = k511Specular;
float k511GlossinessFactor = k511Glossiness;
#ifdef USE_ROUGHNESSMAP
  vec4 k511SpecGloss = texture2D(roughnessMap, vRoughnessMapUv);
  k511SpecularFactor *= k511SpecGloss.rgb;
  k511GlossinessFactor *= k511SpecGloss.a;
#endif
float roughnessFactor = 1.0 - k511GlossinessFactor;
`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        ShaderChunk.lights_physical_fragment
          .replace(
            "material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );",
            "material.diffuseColor = diffuseColor.rgb * (1.0 - max(k511SpecularFactor.r, max(k511SpecularFactor.g, k511SpecularFactor.b)));",
          )
          .replace(
            "material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );",
            "material.specularColor = k511SpecularFactor;",
          ),
      );
  }
}

export function specularGlossinessPlugin(parser: GLTFParser): GLTFLoaderPlugin {
  const get = (index: number) => {
    const value =
      parser.json.materials[index].extensions?.[SPECULAR_GLOSSINESS];
    return value === undefined ? null : schema.parse(value);
  };
  return {
    name: SPECULAR_GLOSSINESS,
    beforeRoot() {
      for (let i = 0; i < (parser.json.materials?.length ?? 0); i++) {
        const value = get(i);
        if (!value) continue;
        // Normalize this parser's private JSON only. Original resource bytes stay intact.
        // Replace the MR fallback before its async texture assignments can start.
        parser.json.materials[i].pbrMetallicRoughness = {
          baseColorFactor: value.diffuseFactor,
          ...(value.diffuseTexture
            ? { baseColorTexture: value.diffuseTexture }
            : {}),
          metallicFactor: 0,
          roughnessFactor: 1 - value.glossinessFactor,
        };
      }
      return null;
    },
    getMaterialType(index) {
      return get(index) ? SpecularGlossinessMaterial : null;
    },
    extendMaterialParams(index, params) {
      const value = get(index);
      if (!value) return null;
      params.specular = new Color().fromArray(value.specularFactor);
      params.glossiness = value.glossinessFactor;
      return value.specularGlossinessTexture
        ? parser.assignTexture(
            params,
            "roughnessMap",
            value.specularGlossinessTexture,
            SRGBColorSpace,
          )
        : Promise.resolve();
    },
  };
}
