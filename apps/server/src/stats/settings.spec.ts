import { describe, expect, test } from "bun:test";

import { StatsSettingsReader } from "./settings";

describe("StatsSettingsReader", () => {
  test("defaults to Stockholm, the commander day log and the November cutover", () => {
    expect(StatsSettingsReader.read({}, "/home/pilot")).toEqual({
      timeZone: "Europe/Stockholm",
      capacityFile: "/home/pilot/.claude/commander/capacity.jsonl",
      backfillUntil: "2026-11-01",
    });
  });

  test("takes each setting from the environment", () => {
    const settings = StatsSettingsReader.read({
      ATLAS_TIME_ZONE: "Europe/London",
      ATLAS_CAPACITY_FILE: "/data/days.jsonl",
      ATLAS_BACKFILL_UNTIL: "2026-10-01",
    });
    expect(settings).toEqual({
      timeZone: "Europe/London",
      capacityFile: "/data/days.jsonl",
      backfillUntil: "2026-10-01",
    });
  });

  test("refuses a time zone or a cutover it cannot read", () => {
    expect(() =>
      StatsSettingsReader.read({ ATLAS_TIME_ZONE: "Nowhere/Else" }),
    ).toThrow("ATLAS_TIME_ZONE");
    expect(() =>
      StatsSettingsReader.read({ ATLAS_BACKFILL_UNTIL: "November" }),
    ).toThrow("ATLAS_BACKFILL_UNTIL");
  });
});
