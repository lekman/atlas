import { describe, expect, it } from "bun:test";

import type { SignalEvent } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { worlds } from "@atlas/worlds";

import { describeEvent } from "./describe";
import { isAbout, whoOf } from "./recordLog";
import { cueFor } from "./useAtlasMap";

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
} satisfies SignalEvent;

describe("a failing backup in the log", () => {
  it("names the backup, since it is no record on the map", () => {
    expect(describeEvent(worlds.mariner, sampleDataset, failing)).toBe(
      "Telegram from Atlas, for Backup: The Mac mini's backup is failing. Check its status file.",
    );
    expect(
      describeEvent(worlds.mariner, sampleDataset, {
        ...failing,
        event: "cleared",
        text: "The backup works again.",
      }),
    ).toBe("Telegram from Atlas, for Backup: The backup works again.");
  });

  it("comes from Atlas, is about no record, and plays no sound", () => {
    expect(whoOf(sampleDataset, failing)).toBe("Atlas");
    expect(isAbout(sampleDataset, failing, "tracking")).toBe(false);
    expect(cueFor(failing)).toBeNull();
  });
});
