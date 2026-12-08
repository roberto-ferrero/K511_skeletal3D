import {
  NearestFilter,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  type Texture as ThreeTexture,
} from "three";

const textureCache = new Map<string, Texture>();
const textureLoader = new TextureLoader();

export function configureSpriteTexture(texture: ThreeTexture): void {
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
}

export function loadNoCodeSpriteTexture(url: string): Promise<Texture> {
  const cached = textureCache.get(url);
  if (cached) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve, reject) => {
    textureLoader.load(
      url,
      (texture) => {
        configureSpriteTexture(texture);
        textureCache.set(url, texture);
        resolve(texture);
      },
      undefined,
      (error) => {
        reject(
          error instanceof Error
            ? error
            : new Error(`No se pudo cargar: ${url}`),
        );
      },
    );
  });
}

export function preloadNoCodeSpriteTexture(url: string): void {
  void loadNoCodeSpriteTexture(url).catch(() => {
    /* el componente mostrará el placeholder */
  });
}
