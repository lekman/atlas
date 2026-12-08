import { describe, expect, it } from "bun:test";

import { probe, withStorage } from "./console/tests/probe";
import { useWorklistChoices } from "./useWorklistChoices";

const clients = ["kestrel", "halcyon"];

describe("useWorklistChoices", () => {
  it("shows today with done tasks hidden and approved ones shown, when nothing is kept", async () => {
    await withStorage(() => {
      const choices = probe(() => useWorklistChoices(clients));
      expect(choices.band).toBe("today");
      expect([...choices.workFolded]).toEqual([]);
      expect(choices.showDone).toBe(false);
      expect(choices.showWaiting).toBe(true);
    });
  });

  it("reads the kept band, folds and filters", async () => {
    await withStorage(
      () => {
        const choices = probe(() => useWorklistChoices(clients));
        expect(choices.band).toBe("backlog");
        expect([...choices.workFolded]).toEqual(["kestrel"]);
        expect(choices.showDone).toBe(true);
        expect(choices.showWaiting).toBe(false);
      },
      {
        "db.band": "backlog",
        "db.collapsed": '["kestrel"]',
        "db.showDone": "1",
        "db.showWaiting": "0",
      },
    );
  });

  it("folds each client on the first visit to the backlog only", async () => {
    const first = await withStorage(() => {
      probe(() => useWorklistChoices(clients)).chooseBand("backlog");
    });
    expect(first.get("db.band")).toBe("backlog");
    expect(first.get("db.planInit")).toBe("1");
    expect(JSON.parse(first.get("db.collapsed") ?? "[]")).toContain(
      "Q1-do-now|kestrel",
    );
    const later = await withStorage(
      () => {
        probe(() => useWorklistChoices(clients)).chooseBand("backlog");
      },
      { "db.planInit": "1" },
    );
    expect(later.get("db.collapsed")).toBeUndefined();
  });

  it("shows a band without folding, and keeps the folds and filters", async () => {
    const kept = await withStorage(() => {
      const choices = probe(() => useWorklistChoices(clients));
      choices.showBand("backlog");
      choices.toggleFold("halcyon");
      choices.toggleDone();
      choices.toggleWaiting();
    });
    expect(kept.get("db.band")).toBe("backlog");
    expect(kept.get("db.planInit")).toBeUndefined();
    expect(kept.get("db.collapsed")).toBe('["halcyon"]');
    expect(kept.get("db.showDone")).toBe("1");
    expect(kept.get("db.showWaiting")).toBe("0");
  });
});
