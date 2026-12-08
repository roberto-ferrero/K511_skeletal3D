import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPut } from "@shared/api/client";
import { TimelineSession } from "./TimelineSession";
import { parseTimelineSnapshot, snapshotFingerprint } from "./timelineSnapshot";
import { timelineSnapshotApi } from "./timelineSnapshotApi";

vi.mock("@shared/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn() }));

function emptySnapshot() {
  const session = new TimelineSession();
  const snapshot = session.getLevel("project", "level").snapshot();
  session.dispose();
  return snapshot;
}

beforeEach(() => vi.resetAllMocks());

describe("timeline snapshot API and validation", () => {
  it("round-trips a validated envelope and sends the expected revision", async () => {
    const snapshot = emptySnapshot();
    vi.mocked(apiGet).mockResolvedValue({
      data: {
        project_id: "project",
        page_client_id: "level",
        snapshot,
        revision: 4,
        saved_at: "now",
      },
    });
    expect(await timelineSnapshotApi.load("project", "level")).toEqual({
      snapshot,
      revision: 4,
      saved_at: "now",
    });
    vi.mocked(apiPut).mockResolvedValue({
      data: { revision: 5, saved_at: "later" },
    });
    expect(await timelineSnapshotApi.save(snapshot, 4)).toEqual({
      revision: 5,
      saved_at: "later",
    });
    expect(apiPut).toHaveBeenCalledWith(
      "/api/v1/projects/project/pages/level/timeline",
      { snapshot, expected_revision: 4 },
      { skipAuthRedirect: true, skipForbiddenRedirect: true },
    );
  });

  it("only treats the exact missing-snapshot error as empty", async () => {
    const failure = (code: string) => ({
      response: { status: 404, data: { error: { code } } },
    });
    vi.mocked(apiGet).mockRejectedValueOnce(
      failure("timeline_snapshot_not_found"),
    );
    expect(await timelineSnapshotApi.load("project", "level")).toBeNull();
    vi.mocked(apiGet).mockRejectedValueOnce(failure("page_not_found"));
    await expect(timelineSnapshotApi.load("project", "level")).rejects.toEqual(
      failure("page_not_found"),
    );
  });

  it("rejects mismatched identity, unsupported format and malformed nested documents", () => {
    const snapshot = emptySnapshot();
    expect(() =>
      parseTimelineSnapshot(
        { ...snapshot, formatVersion: 2 },
        "project",
        "level",
      ),
    ).toThrow();
    expect(() => parseTimelineSnapshot(snapshot, "another", "level")).toThrow();
    snapshot.document.sheetsById.level.sequence!.length = -1;
    expect(() => parseTimelineSnapshot(snapshot, "project", "level")).toThrow();
  });

  it("rejects prototype keys before hydrating any engine maps", () => {
    const snapshot = emptySnapshot();
    snapshot.bindings = JSON.parse('{"__proto__":{}}');
    expect(() => parseTimelineSnapshot(snapshot, "project", "level")).toThrow();
  });

  it("rejects prototype traversal encoded in a track property path", () => {
    const snapshot = emptySnapshot();
    snapshot.document.sheetsById.level.sequence!.tracksByObject.__Timeline411_Events__ =
      {
        trackIdByPropPath: { '["__proto__","polluted"]': "track" },
        trackData: { track: { type: "BasicKeyframedTrack", keyframes: [] } },
      };
    expect(() => parseTimelineSnapshot(snapshot, "project", "level")).toThrow();
    expect(Object.prototype).not.toHaveProperty("polluted");
  });

  it("ignores revision bookkeeping and record key order for the dirty baseline", () => {
    const snapshot = emptySnapshot();
    const changed = JSON.parse(JSON.stringify(snapshot));
    changed.document.revisionHistory = ["new-id"];
    changed.document = {
      sheetsById: changed.document.sheetsById,
      revisionHistory: ["other"],
      definitionVersion: "0.4.0",
    };
    expect(snapshotFingerprint(snapshot)).toBe(snapshotFingerprint(changed));
  });
});
