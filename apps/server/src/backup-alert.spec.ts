import { describe, expect, test } from "bun:test";

import { BackupSignalEvent } from "@atlas/core";

import { BackupAlert } from "./backup-alert";
import type { BackupAnswer } from "./backup-health";

const now = new Date("2026-12-17T12:00:00.000Z");
const answer = (ok: boolean): BackupAnswer => ({
  enabled: true,
  ok,
  snapshotAt: null,
  offsiteAt: null,
  restoreTestedAt: null,
  failures: ok ? 0 : 1,
});
const open = {
  key: "atlas:backup:2026-12-17T09:00:00.000Z",
  since: "2026-12-17T09:00:00.000Z",
};

describe("BackupAlert", () => {
  test("opens a spell when the backup stops being healthy", () => {
    const signal = BackupAlert.next(null, answer(false), now);
    expect(signal).toEqual({
      type: "signal",
      source: "atlas",
      key: "atlas:backup:2026-12-17T12:00:00.000Z",
      kind: "backup",
      event: "failing",
      client: null,
      recordIds: [],
      at: "2026-12-17T12:00:00.000Z",
      text: "The Mac mini's backup is failing. Check its status file.",
    });
    expect(BackupSignalEvent.safeParse(signal).success).toBe(true);
  });

  test("closes the spell with the same key once the backup works again", () => {
    expect(BackupAlert.next(open, answer(true), now)).toMatchObject({
      key: open.key,
      event: "cleared",
      text: "The backup works again.",
    });
  });

  test("records nothing while the state holds, or with no status file", () => {
    expect(BackupAlert.next(open, answer(false), now)).toBeNull();
    expect(BackupAlert.next(null, answer(true), now)).toBeNull();
    expect(BackupAlert.next(null, { enabled: false }, now)).toBeNull();
  });
});
