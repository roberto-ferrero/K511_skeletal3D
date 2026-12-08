import { describe, it, expect } from "vitest";
import type { ProjectMetadata } from "@shared/types/pageGraph";
import {
  DEFAULT_PROJECT_HEIGHT,
  DEFAULT_PROJECT_WIDTH,
  normalizeProjectMetadata,
} from "./projectMetadata";

describe("normalizeProjectMetadata", () => {
  it("returns defaults when metadata is null", () => {
    const metadata = normalizeProjectMetadata(null);

    expect(metadata.width).toBe(DEFAULT_PROJECT_WIDTH);
    expect(metadata.height).toBe(DEFAULT_PROJECT_HEIGHT);
    expect(metadata.command_mappings).toEqual([]);
    expect(metadata.axis_mappings).toEqual([]);
    expect(metadata.tags).toEqual([]);
    expect(metadata.keep_proportions).toBe(false);
  });

  it("returns defaults when metadata is undefined", () => {
    expect(normalizeProjectMetadata(undefined).width).toBe(
      DEFAULT_PROJECT_WIDTH,
    );
  });

  it("preserves valid metadata untouched", () => {
    const source: ProjectMetadata = {
      keep_proportions: true,
      width: 800,
      height: 600,
      ratio: "4:3",
      tags: ["arcade"],
      command_mappings: [],
      axis_mappings: [],
      lock_z_axis: true,
    };

    const metadata = normalizeProjectMetadata(source);

    expect(metadata.width).toBe(800);
    expect(metadata.height).toBe(600);
    expect(metadata.ratio).toBe("4:3");
    expect(metadata.keep_proportions).toBe(true);
    expect(metadata.tags).toEqual(["arcade"]);
    expect(metadata.lock_z_axis).toBe(true);
  });

  it("fills only the missing dimensions on partial metadata", () => {
    const partial = { width: 640 } as ProjectMetadata;

    const metadata = normalizeProjectMetadata(partial);

    expect(metadata.width).toBe(640);
    expect(metadata.height).toBe(DEFAULT_PROJECT_HEIGHT);
  });

  // The backend defaults a null metadata column to a struct whose optional
  // fields serialize as explicit nulls, so this is the real payload shape the
  // SPA receives for a legacy project.
  it("replaces the explicit nulls the API sends for a defaulted embed", () => {
    const fromApi = {
      keep_proportions: null,
      width: 1920,
      height: 1080,
      ratio: null,
      tags: null,
      command_mappings: null,
      axis_mappings: null,
      lock_z_axis: null,
    } as unknown as ProjectMetadata;

    const metadata = normalizeProjectMetadata(fromApi);

    expect(metadata.command_mappings).toEqual([]);
    expect(metadata.axis_mappings).toEqual([]);
    expect(metadata.tags).toEqual([]);
    expect(metadata.keep_proportions).toBe(false);
    expect(metadata.ratio).toBe("16:9");
  });
});
