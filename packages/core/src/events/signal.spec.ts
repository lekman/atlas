import { describe, expect, it } from "bun:test";

import { SignalEvent } from "./signal";

const at = "2026-11-09T12:00:00.000Z";

describe("signals", () => {
  it("tells a backup signal from an agent signal by its kind", () => {
    const backup = SignalEvent.parse({
      type: "signal",
      source: "atlas",
      key: `atlas:backup:${at}`,
      kind: "backup",
      event: "failing",
      client: null,
      recordIds: [],
      at,
      text: "The Mac mini's backup is failing. Check its status file.",
    });
    expect(backup.kind).toBe("backup");
  });

  it("refuses a backup signal shaped as an idle agent's", () => {
    expect(
      SignalEvent.safeParse({
        type: "signal",
        source: "atlas",
        key: `atlas:backup:${at}`,
        kind: "backup",
        event: "idle_with_work",
        client: null,
        recordIds: [],
        at,
        text: "Idle",
      }).success,
    ).toBe(false);
  });
});
