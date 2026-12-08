import { describe, expect, it } from "vitest";

import {
  migrationWillReportProgress,
  shouldKeepMigrationSpinner,
  type PublishMigrationOutcome,
} from "./drive";

describe("migrationWillReportProgress", () => {
  // `already_running` is the one that bit us: the publish endpoint returns it when a migrate
  // for this blob was already in flight, and its events land on the same channel. Treating it
  // like the outcomes that report nothing tore the spinner down mid-migration.
  it("keeps progress up for the outcomes that emit events", () => {
    expect(migrationWillReportProgress("enqueued")).toBe(true);
    expect(migrationWillReportProgress("already_running")).toBe(true);
  });

  it("does not wait on the outcomes that emit nothing", () => {
    expect(migrationWillReportProgress("not_needed")).toBe(false);
    expect(migrationWillReportProgress("shared_blob")).toBe(false);
  });

  // Guards the enum itself: a new outcome added to the type without a decision here would
  // otherwise silently fall through to "no progress".
  it("covers every declared outcome", () => {
    const all: PublishMigrationOutcome[] = [
      "enqueued",
      "already_running",
      "not_needed",
      "shared_blob",
    ];

    expect(all.filter(migrationWillReportProgress)).toEqual([
      "enqueued",
      "already_running",
    ]);
  });
});

describe("shouldKeepMigrationSpinner", () => {
  // The bug this guards: with Oban inline the job finishes inside the request, so `completed`
  // is broadcast before the browser joins the channel. Trusting the outcome alone left the
  // node spinning on an event that had already gone out, with nothing left to clear it.
  it("takes the spinner down when the blob already finished migrating", () => {
    expect(shouldKeepMigrationSpinner("enqueued", null)).toBe(false);
    expect(shouldKeepMigrationSpinner("enqueued", "completed")).toBe(false);
    expect(shouldKeepMigrationSpinner("enqueued", "failed")).toBe(false);
    expect(shouldKeepMigrationSpinner("already_running", undefined)).toBe(
      false,
    );
  });

  it("keeps it up only while the blob is still pending", () => {
    expect(shouldKeepMigrationSpinner("enqueued", "pending")).toBe(true);
    expect(shouldKeepMigrationSpinner("already_running", "pending")).toBe(true);
  });

  // A pending blob whose outcome promises no events is still a dead wait.
  it("does not wait on outcomes that never report", () => {
    expect(shouldKeepMigrationSpinner("not_needed", "pending")).toBe(false);
    expect(shouldKeepMigrationSpinner("shared_blob", "pending")).toBe(false);
  });
});
