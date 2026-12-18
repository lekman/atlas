import { describe, expect, it } from "bun:test";

import { BackupSignalEvent } from "./backup-signal";

const failing = {
  type: "signal",
  source: "atlas",
  key: "atlas:backup:2026-11-09T12:00:00.000Z",
  kind: "backup",
  event: "failing",
  client: null,
  recordIds: [],
  at: "2026-11-09T12:00:00.000Z",
  text: "The Mac mini's backup is failing. Check its status file.",
} satisfies BackupSignalEvent;

describe("backup signals", () => {
  it("accepts a failing backup and its clearing", () => {
    expect(BackupSignalEvent.safeParse(failing).success).toBe(true);
    expect(
      BackupSignalEvent.safeParse({
        ...failing,
        event: "cleared",
        text: "The backup works again.",
      }).success,
    ).toBe(true);
  });

  it("refuses a client, a record, another source or another event", () => {
    const refused = [
      { ...failing, client: "halcyon" },
      { ...failing, recordIds: ["retry-webhooks"] },
      { ...failing, source: "github" },
      { ...failing, event: "slow" },
    ];
    for (const event of refused)
      expect(BackupSignalEvent.safeParse(event).success).toBe(false);
  });
});
