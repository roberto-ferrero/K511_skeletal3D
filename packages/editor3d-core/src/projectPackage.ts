import {
  resourceSchema,
  type ProjectDocument,
  type ResourceRecord,
} from "./model";
import { parseProject } from "./validation";

/**
 * One self-contained file: the authored document plus the bytes of every
 * resource it references, so a project survives a reload or another machine.
 */
export const PROJECT_PACKAGE_FORMAT = "k511-project";
export const PROJECT_PACKAGE_VERSION = 1;
export type PackedResource = { record: ResourceRecord; bytes: Uint8Array };

const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Base64 without DOM or Node globals, so the core stays platform-free. */
export function encodeBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  let chunk = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!,
      b = bytes[i + 1],
      c = bytes[i + 2];
    chunk +=
      alphabet[a >> 2]! +
      alphabet[((a & 3) << 4) | ((b ?? 0) >> 4)]! +
      (b === undefined ? "=" : alphabet[((b & 15) << 2) | ((c ?? 0) >> 6)]!) +
      (c === undefined ? "=" : alphabet[c & 63]!);
    if (chunk.length >= 8192) {
      parts.push(chunk);
      chunk = "";
    }
  }
  parts.push(chunk);
  return parts.join("");
}
export function decodeBase64(text: string): Uint8Array {
  if (text.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text))
    throw new Error("project.invalidBytes");
  const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  const bytes = new Uint8Array((text.length / 4) * 3 - padding);
  const value = (index: number) => {
    const code = text.charCodeAt(index);
    return code === 61
      ? 0
      : code >= 97
        ? code - 71
        : code >= 65
          ? code - 65
          : code >= 48
            ? code + 4
            : code === 43
              ? 62
              : 63;
  };
  for (let i = 0, o = 0; i < text.length; i += 4) {
    const n =
      (value(i) << 18) |
      (value(i + 1) << 12) |
      (value(i + 2) << 6) |
      value(i + 3);
    if (o < bytes.length) bytes[o++] = n >> 16;
    if (o < bytes.length) bytes[o++] = (n >> 8) & 255;
    if (o < bytes.length) bytes[o++] = n & 255;
  }
  return bytes;
}
export function packProject(
  input: ProjectDocument,
  resources: readonly PackedResource[],
): string {
  const document = parseProject(input);
  const byId = new Map(resources.map((r) => [r.record.id, r]));
  return JSON.stringify({
    format: PROJECT_PACKAGE_FORMAT,
    version: PROJECT_PACKAGE_VERSION,
    document,
    resources: document.resources.map((record) => {
      const entry = byId.get(record.id);
      if (!entry || entry.bytes.byteLength !== record.byteLength)
        throw new Error("project.missingResource");
      return { id: record.id, base64: encodeBase64(entry.bytes) };
    }),
  });
}
/** Validates everything before returning, so a bad file changes nothing. */
export function unpackProject(text: string): {
  document: ProjectDocument;
  resources: PackedResource[];
} {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("project.invalidFile");
  }
  const file = data as {
    format?: unknown;
    version?: unknown;
    document?: unknown;
    resources?: unknown;
  } | null;
  if (file?.format !== PROJECT_PACKAGE_FORMAT || !Array.isArray(file.resources))
    throw new Error("project.invalidFile");
  if (file.version !== PROJECT_PACKAGE_VERSION)
    throw new Error("project.unsupportedVersion");
  const document = parseProject(file.document as ProjectDocument);
  const encoded = new Map<string, string>();
  for (const item of file.resources as { id?: unknown; base64?: unknown }[])
    if (typeof item?.id === "string" && typeof item.base64 === "string")
      encoded.set(item.id, item.base64);
  const resources = document.resources.map((input) => {
    const record = resourceSchema.parse(input),
      base64 = encoded.get(record.id);
    if (base64 === undefined) throw new Error("project.missingResource");
    const bytes = decodeBase64(base64);
    if (bytes.byteLength !== record.byteLength)
      throw new Error("project.invalidBytes");
    return { record, bytes };
  });
  return { document, resources };
}
