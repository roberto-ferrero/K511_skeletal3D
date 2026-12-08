import {
  CompressedTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  Texture,
  type WebGLRenderer,
} from "three";

const { detectSupport, setTranscoderPath, dispose, FakeKTX2Loader } =
  vi.hoisted(() => {
    const detectSupport = vi.fn();
    const setTranscoderPath = vi.fn();
    const dispose = vi.fn();

    class FakeKTX2Loader {
      setTranscoderPath(path: string) {
        setTranscoderPath(path);
        return this;
      }
      detectSupport(renderer: unknown) {
        detectSupport(renderer);
        return this;
      }
      dispose() {
        dispose();
      }
    }

    return { detectSupport, setTranscoderPath, dispose, FakeKTX2Loader };
  });

vi.mock("three/examples/jsm/loaders/KTX2Loader.js", () => ({
  KTX2Loader: FakeKTX2Loader,
}));

import {
  KTX2_TRANSCODER_PATH,
  applyTextureFiltering,
  configureKtx2Loader,
  isKtx2DecodeError,
  disposeKtx2Loader,
  getKtx2Loader,
  isKtx2Asset,
  isKtx2Url,
} from "./ktx2Texture";

const renderer = () => ({}) as WebGLRenderer;

describe("isKtx2Url", () => {
  it.each([
    "https://cdn.example.com/brick.ktx2",
    "/uploads/brick.KTX2",
    "brick.ktx2",
  ])("detects %s as KTX2", (url) => {
    expect(isKtx2Url(url)).toBe(true);
  });

  it("ignores the query string and hash of a signed URL", () => {
    expect(
      isKtx2Url("https://s3.example.com/brick.ktx2?X-Amz-Signature=abc"),
    ).toBe(true);
    expect(isKtx2Url("https://s3.example.com/brick.ktx2#frag")).toBe(true);
  });

  it("does not treat raster formats or KTX v1 as KTX2", () => {
    expect(isKtx2Url("brick.png")).toBe(false);
    expect(isKtx2Url("brick.ktx")).toBe(false);
    // ".ktx2" only counts as an extension, never as a substring of the path.
    expect(isKtx2Url("https://cdn.example.com/ktx2/brick.png")).toBe(false);
  });

  it("detects a signed download URL via the filename query", () => {
    expect(
      isKtx2Url("/api/v1/assets/download?token=abc&filename=2d_etc1s.ktx2"),
    ).toBe(true);
    expect(isKtx2Url("/api/v1/assets/download?token=abc")).toBe(false);
  });

  it.each([undefined, null, ""])("returns false for %s", (url) => {
    expect(isKtx2Url(url)).toBe(false);
  });
});

describe("isKtx2Asset", () => {
  it("detects the MIME agreed with the API in #531", () => {
    expect(
      isKtx2Asset({ file_type: "image/ktx2", file_url: "/uploads/abc123" }),
    ).toBe(true);
  });

  it("falls back to the extension when the URL carries no MIME", () => {
    expect(
      isKtx2Asset({ file_type: "", file_url: "/uploads/brick.ktx2" }),
    ).toBe(true);
    expect(
      isKtx2Asset({
        file_type: "application/octet-stream",
        file_name: "brick.ktx2",
        file_url: "/uploads/abc123",
      }),
    ).toBe(true);
  });

  it("leaves raster assets on the TextureLoader path", () => {
    expect(
      isKtx2Asset({ file_type: "image/png", file_url: "/uploads/brick.png" }),
    ).toBe(false);
  });
});

describe("configureKtx2Loader", () => {
  beforeEach(() => vi.clearAllMocks());

  it("points the loader at the shared transcoder and detects GPU support", () => {
    const gl = renderer();
    const loader = new FakeKTX2Loader();

    const configured = configureKtx2Loader(
      loader as never,
      gl,
    ) as unknown as FakeKTX2Loader;

    expect(setTranscoderPath).toHaveBeenCalledWith(KTX2_TRANSCODER_PATH);
    expect(KTX2_TRANSCODER_PATH).toMatch(/basis\/$/);
    expect(detectSupport).toHaveBeenCalledWith(gl);
    expect(configured).toBe(loader);
  });
});

describe("getKtx2Loader", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reuses one configured loader per renderer", () => {
    const gl = renderer();

    const first = getKtx2Loader(gl);
    const second = getKtx2Loader(gl);

    expect(first).toBe(second);
    expect(detectSupport).toHaveBeenCalledTimes(1);
  });

  it("builds a separate loader for a different renderer", () => {
    const first = getKtx2Loader(renderer());
    const second = getKtx2Loader(renderer());

    expect(first).not.toBe(second);
  });

  it("disposes and forgets the loader so a new renderer starts clean", () => {
    const gl = renderer();
    const first = getKtx2Loader(gl);

    disposeKtx2Loader(gl);

    expect(dispose).toHaveBeenCalledTimes(1);
    expect(getKtx2Loader(gl)).not.toBe(first);
  });

  it("is a no-op when the renderer never built a loader", () => {
    disposeKtx2Loader(renderer());
    expect(dispose).not.toHaveBeenCalled();
  });
});

describe("applyTextureFiltering", () => {
  // `needsUpdate` is a write-only setter in three; `version` is what it bumps.
  it("applies nearest filtering and disables mipmaps on raster textures", () => {
    const texture = new Texture();
    const version = texture.version;

    applyTextureFiltering(texture, "nearest");

    expect(texture.minFilter).toBe(NearestFilter);
    expect(texture.magFilter).toBe(NearestFilter);
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.version).toBeGreaterThan(version);
  });

  it("applies linear filtering with mipmaps on raster textures", () => {
    const texture = new Texture();
    texture.generateMipmaps = false;

    applyTextureFiltering(texture, "linear");

    expect(texture.minFilter).toBe(LinearMipmapLinearFilter);
    expect(texture.magFilter).toBe(LinearFilter);
    expect(texture.generateMipmaps).toBe(true);
  });

  it("never asks a compressed texture to generate mipmaps", () => {
    // A KTX2 texture carries its mip chain in the file; generating mipmaps
    // raises a WebGL error and leaves the mesh untextured.
    const texture = new CompressedTexture([], 4, 4);
    texture.generateMipmaps = false;
    const originalMinFilter = texture.minFilter;
    const version = texture.version;

    applyTextureFiltering(texture, "linear");

    expect(texture.generateMipmaps).toBe(false);
    expect(texture.minFilter).toBe(originalMinFilter);
    expect(texture.version).toBeGreaterThan(version);
  });

  it("still honours nearest filtering on a compressed texture", () => {
    const texture = new CompressedTexture([], 4, 4);
    texture.generateMipmaps = false;

    applyTextureFiltering(texture, "nearest");

    expect(texture.minFilter).toBe(NearestFilter);
    expect(texture.magFilter).toBe(NearestFilter);
    expect(texture.generateMipmaps).toBe(false);
  });
});

describe("isKtx2DecodeError (#533)", () => {
  it("recognises a transcoder failure", () => {
    expect(
      isKtx2DecodeError(
        new Error("THREE.KTX2Loader:\tInvalid or unsupported .ktx2 file"),
      ),
    ).toBe(true);
    expect(
      isKtx2DecodeError(new Error("THREE.KTX2Loader: .transcodeImage failed.")),
    ).toBe(true);
  });

  it("recognises a GLTF that requires KHR_texture_basisu with no loader wired", () => {
    expect(
      isKtx2DecodeError(
        new Error(
          "THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures",
        ),
      ),
    ).toBe(true);
  });

  it("sees through the wrapper react-three-fiber puts around loader errors", () => {
    // useLoader rejects with `Could not load <url>: <original message>`.
    expect(
      isKtx2DecodeError(
        new Error(
          "Could not load /uploads/robot.glb: THREE.KTX2Loader: Unknown Basis encoding",
        ),
      ),
    ).toBe(true);
  });

  it("recognises a container ktx-parse refuses outright", () => {
    // What a GLB whose embedded KTX2 payload is corrupt actually produces.
    expect(isKtx2DecodeError(new Error("Missing KTX 2.0 identifier."))).toBe(
      true,
    );
  });

  it("does not claim unrelated model failures", () => {
    expect(isKtx2DecodeError(new Error("Unexpected end of file"))).toBe(false);
    expect(isKtx2DecodeError(new Error("404 Not Found"))).toBe(false);
    expect(isKtx2DecodeError(undefined)).toBe(false);
    expect(isKtx2DecodeError(null)).toBe(false);
  });

  it("handles a non-Error rejection", () => {
    expect(isKtx2DecodeError("THREE.KTX2Loader: Invalid texture")).toBe(true);
    expect(isKtx2DecodeError({ status: 500 })).toBe(false);
  });
});
