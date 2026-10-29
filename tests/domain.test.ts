import { describe, expect, it } from "vitest";
import {
  assertJson,
  deserializeProject,
  parseProject,
  resolveTarget,
  serializeProject,
  targetKey,
  type AssemblyAsset,
  type ProjectDocument,
} from "@k511/core";
import { fixture } from "./fixtures";

describe("versioned serializable domain", () => {
  it("round-trips rigs, clips, rules and nested overrides without mutable aliases", () => {
    const original = fixture();
    const restored = deserializeProject(serializeProject(original));
    expect(restored).toEqual(original);
    restored.instances[0].transform.position[0] = 7;
    expect(original.instances[0].transform.position[0]).toBe(0);
    expect(JSON.parse(serializeProject(original))).not.toHaveProperty(
      "selection",
    );
  });
  it("addresses repeated nested definitions by occurrence, independently of names and order", () => {
    const project = fixture();
    const left = {
      occurrenceIds: ["left"],
      kind: "node",
      id: "upper",
    } as const;
    const right = {
      occurrenceIds: ["right"],
      kind: "node",
      id: "upper",
    } as const;
    const leftAddress = { ...left, occurrenceIds: [...left.occurrenceIds] };
    const rightAddress = { ...right, occurrenceIds: [...right.occurrenceIds] };
    expect(targetKey(leftAddress)).not.toBe(targetKey(rightAddress));
    const robot = project.assets[2] as AssemblyAsset;
    robot.nodes.reverse();
    robot.nodes[1].name = "Renamed";
    expect(
      resolveTarget(parseProject(project).assets, "robot", leftAddress).target
        .id,
    ).toBe("upper");
    expect(() =>
      resolveTarget(project.assets, "robot", {
        ...leftAddress,
        occurrenceIds: ["missing"],
      }),
    ).toThrow(/Missing occurrence/);
  });
  it.each<[string, (project: ProjectDocument) => void]>([
    [
      "unsupported version",
      (p) => {
        Object.assign(p, { version: 2 });
      },
    ],
    [
      "duplicate ID",
      (p) => {
        p.assets.push(p.assets[0]);
      },
    ],
    [
      "non-finite transform",
      (p) => {
        p.instances[0].transform.position[0] = Infinity;
      },
    ],
    [
      "zero scale",
      (p) => {
        p.instances[0].transform.scale[1] = 0;
      },
    ],
    [
      "invalid quaternion",
      (p) => {
        p.instances[0].transform.rotation = [0, 0, 0, 0];
      },
    ],
    [
      "missing instance asset",
      (p) => {
        p.instances[0].assetId = "missing";
      },
    ],
    [
      "missing parent",
      (p) => {
        p.instances[0].parentId = "missing";
      },
    ],
    [
      "cyclic parents",
      (p) => {
        p.instances[0].parentId = "robot-b";
        p.instances[1].parentId = "robot-a";
      },
    ],
    [
      "duplicate sibling name",
      (p) => {
        p.instances[1].name = p.instances[0].name;
      },
    ],
    [
      "cyclic asset graph",
      (p) => {
        (p.assets[1] as AssemblyAsset).nodes[0].assetId = "robot";
      },
    ],
    [
      "missing child asset",
      (p) => {
        (p.assets[1] as AssemblyAsset).nodes[0].assetId = "missing";
      },
    ],
    [
      "nonuniform rig ancestry",
      (p) => {
        p.instances[0].transform.scale = [1, 2, 1];
      },
    ],
    [
      "missing bone",
      (p) => {
        (p.assets[1] as AssemblyAsset).rig!.bindings[0].boneId = "missing";
      },
    ],
    [
      "invalid IK chain",
      (p) => {
        (p.assets[1] as AssemblyAsset).rig!.chains[0].midBoneId = "shoulder";
      },
    ],
    [
      "competing IK writers",
      (p) => {
        const rig = (p.assets[1] as AssemblyAsset).rig!;
        rig.chains.push({ ...rig.chains[0], id: "other" });
      },
    ],
    [
      "missing clip sheet",
      (p) => {
        (p.assets[1] as AssemblyAsset).clips[0].sheetId = "missing";
      },
    ],
    [
      "missing animation target",
      (p) => {
        (p.assets[1] as AssemblyAsset).clips[0].targets[0].target = {
          kind: "bone",
          occurrenceIds: [],
          id: "missing",
        };
      },
    ],
    [
      "missing event action clip",
      (p) => {
        (p.assets[1] as AssemblyAsset).rules[0].action = {
          type: "play",
          occurrenceIds: [],
          clipId: "missing",
          policy: "replace",
        };
      },
    ],
    [
      "missing override target",
      (p) => {
        p.instances[0].overrides[0].target = {
          kind: "node",
          occurrenceIds: ["left"],
          id: "missing",
        };
      },
    ],
    [
      "unsafe override path",
      (p) => {
        p.instances[0].overrides[0].propertyPath = ["__proto__", "polluted"];
      },
    ],
  ])("rejects %s before accepting a document", (_, change) => {
    const project = fixture();
    change(project);
    expect(() => parseProject(project)).toThrow();
  });
  it("rejects lossy and unsafe JavaScript values instead of silently coercing them", () => {
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    const namedArray = Object.assign(new Array(1), { extra: true });
    expect(() => assertJson(namedArray)).toThrow(/array properties/);
    for (const invalid of [
      undefined,
      new Date(),
      { fn: () => 0 },
      { x: undefined },
      NaN,
      cycle,
      new Array(2),
      JSON.parse('{"__proto__":{}}'),
    ]) {
      expect(() => assertJson(invalid)).toThrow();
    }
    const getter = {
      get value() {
        throw new Error("Getter should not execute");
      },
    };
    expect(() => assertJson(getter)).toThrow(/Accessors/);
  });
});
