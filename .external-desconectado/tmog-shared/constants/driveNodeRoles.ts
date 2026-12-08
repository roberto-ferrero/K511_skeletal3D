export const NODE_ROLE_ALLOWLIST = [
  "script",
  "texture",
  "audio",
  "spritesheet",
  "prefab",
] as const;

export type NodeRole = (typeof NODE_ROLE_ALLOWLIST)[number];
