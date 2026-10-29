import {
  assetSchema,
  resourceSchema,
  createProject,
  type AssetDefinition,
  type ResourceRecord,
} from "./model";
import { assertJson, parseProject } from "./validation";

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export interface AssetRepository {
  get(id: string): Promise<AssetDefinition | undefined>;
  list(): Promise<AssetDefinition[]>;
  save(asset: AssetDefinition, expectedRevision: number | null): Promise<void>;
}
export interface ResourceRepository {
  get(
    id: string,
  ): Promise<{ record: ResourceRecord; bytes: Uint8Array } | undefined>;
  list(): Promise<ResourceRecord[]>;
  put(record: ResourceRecord, bytes: Uint8Array): Promise<void>;
  remove(id: string): Promise<void>;
}
export class MemoryResourceRepository implements ResourceRepository {
  private entries = new Map<
    string,
    { record: ResourceRecord; bytes: Uint8Array }
  >();
  async get(id: string) {
    const entry = this.entries.get(id);
    return entry
      ? { record: copy(entry.record), bytes: entry.bytes.slice() }
      : undefined;
  }
  async list() {
    return [...this.entries.values()].map(({ record }) => copy(record));
  }
  async remove(id: string) {
    this.entries.delete(id);
  }
  async put(input: ResourceRecord, bytes: Uint8Array) {
    assertJson(input);
    const record = resourceSchema.parse(input);
    if (record.byteLength !== bytes.byteLength)
      throw new Error("Resource byte length does not match its metadata");
    this.entries.set(record.id, { record: copy(record), bytes: bytes.slice() });
  }
}
export class MemoryAssetRepository implements AssetRepository {
  private entries = new Map<string, AssetDefinition>();
  constructor(private readonly resources: ResourceRepository) {}
  async get(id: string) {
    const asset = this.entries.get(id);
    return asset ? copy(asset) : undefined;
  }
  async list() {
    return [...this.entries.values()].map(copy);
  }
  async save(input: AssetDefinition, expectedRevision: number | null) {
    assertJson(input);
    const asset = assetSchema.parse(input);
    const resourceRecords = await this.resources.list();
    // Check revision after asynchronous reads so competing saves cannot overwrite.
    const current = this.entries.get(asset.id);
    if ((current?.revision ?? null) !== expectedRevision)
      throw new Error("Asset revision conflict");
    if (asset.revision !== (expectedRevision ?? 0) + 1)
      throw new Error("Asset revision must advance by one");
    const next = new Map(this.entries);
    next.set(asset.id, asset);
    parseProject({
      ...createProject(),
      assets: [...next.values()],
      resources: resourceRecords,
    });
    this.entries = next;
  }
}
