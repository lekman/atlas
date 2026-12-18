import { describe, expect, it } from "bun:test";

import { AtlasEvent } from "./atlas-event";

describe("Atlas events", () => {
  it("accepts a message, and a failing backup as a signal", () => {
    expect(
      AtlasEvent.safeParse({
        type: "agent-message",
        from: "halcyon-builder",
        to: "kestrel-planner",
        text: "Webhooks retry now",
      }).success,
    ).toBe(true);
    expect(
      AtlasEvent.safeParse({
        type: "signal",
        source: "atlas",
        key: "atlas:backup:2026-11-09T12:00:00.000Z",
        kind: "backup",
        event: "failing",
        client: null,
        recordIds: [],
        at: "2026-11-09T12:00:00.000Z",
        text: "The Mac mini's backup is failing. Check its status file.",
      }).success,
    ).toBe(true);
  });

  it("refuses an event type it does not know", () => {
    expect(
      AtlasEvent.safeParse({ type: "weather", text: "Rain" }).success,
    ).toBe(false);
  });
});
