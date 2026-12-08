import { NODE_ROLE_ALLOWLIST } from "./driveNodeRoles";

/**
 * Contract test: the frontend allowlist must match the backend NodeRolePolicy
 * allowlist from issue #651. Any divergence must fail here — not as a silent
 * 422 in production.
 *
 * Backend source of truth:
 *   lib/tmog/cms/policies/node_role_policy.ex — @allowlist
 *
 * When the backend adds or removes a role, update BOTH this list and the
 * backend policy, then run this test to confirm parity.
 */

const BACKEND_NODE_ROLE_ALLOWLIST = [
  "script",
  "texture",
  "audio",
  "spritesheet",
  "prefab",
] as const;

describe("NODE_ROLE_ALLOWLIST contract", () => {
  it("contains exactly the same roles as the backend NodeRolePolicy allowlist", () => {
    const frontend = [...NODE_ROLE_ALLOWLIST].sort();
    const backend = [...BACKEND_NODE_ROLE_ALLOWLIST].sort();
    expect(frontend).toEqual(backend);
  });

  it("has no duplicate entries", () => {
    const unique = new Set(NODE_ROLE_ALLOWLIST);
    expect(unique.size).toBe(NODE_ROLE_ALLOWLIST.length);
  });
});
