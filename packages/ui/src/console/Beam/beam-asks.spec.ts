import { describe, expect, it } from "bun:test";

import type { WaitingItem } from "../../sidebar/waiting/model";
import { BeamAsks, beamKey, matchesAsk } from "./beam-asks";
import type { BeamRow } from "./types";

const row = (
  item: Partial<WaitingItem>,
  client: string | null = null,
): BeamRow => ({
  item: { kind: "question", ...item },
  client,
});
const names: Record<string, string> = {
  kestrel: "Kestrel Freight",
  meridian: "Meridian Labs",
};
const systemName = (client: string) => names[client] ?? client;
const filter = {
  scope: null,
  query: "",
  operator: "Alex",
  showAnswered: false,
  systemName,
  answered: () => null,
};

describe("BeamAsks.key", () => {
  it("is the task's ref, or the ask's kind and id", () => {
    expect(BeamAsks.key({ kind: "task", ref: "kestrel-42" })).toBe(
      "kestrel-42",
    );
    expect(BeamAsks.key({ kind: "commander", id: "dash-1" })).toBe(
      "ask:commander:dash-1",
    );
  });

  it("falls back to the kind and the words", () => {
    expect(BeamAsks.key({ kind: "question", ask: "Which day?" })).toBe(
      "ask:question:Which day?",
    );
    expect(BeamAsks.key({ kind: "task" })).toBe("ask:task:");
  });

  it("is exported as beamKey too", () => {
    expect(beamKey({ kind: "task", ref: "kestrel-42" })).toBe("kestrel-42");
  });
});

describe("BeamAsks.asker", () => {
  it("names the worker of a Commander, Atlas or Herdr ask", () => {
    for (const kind of ["commander", "atlas", "herdr"] as const)
      expect(BeamAsks.asker({ kind, worker: "Halcyon" })).toBe("Halcyon");
  });

  it("is the task's owner for a task, else Commander", () => {
    expect(BeamAsks.asker({ kind: "task", worker: "Halcyon" })).toBe(
      "The task's owner",
    );
    expect(BeamAsks.asker({ kind: "commander" })).toBe("Commander");
    expect(BeamAsks.asker({ kind: "question", worker: "Halcyon" })).toBe(
      "Commander",
    );
  });
});

describe("BeamAsks.matches", () => {
  const ask = row({
    kind: "task",
    ask: "Alex: approve the cut-over window",
    title: "Move the depot scanners",
    worker: "Halcyon",
  });

  it("matches every word in the question, asker, task or system", () => {
    expect(BeamAsks.matches(ask, "", "Alex", "Kestrel Freight")).toBe(true);
    expect(
      BeamAsks.matches(ask, "CUT-OVER kestrel", "Alex", "Kestrel Freight"),
    ).toBe(true);
    expect(
      BeamAsks.matches(ask, "halcyon scanners", "Alex", "Kestrel Freight"),
    ).toBe(true);
  });

  it("matches the asker the list shows when the ask names no worker", () => {
    const question = row({ ask: "Which day suits?" });
    expect(BeamAsks.matches(question, "commander", "Alex", "Other")).toBe(true);
    expect(
      BeamAsks.matches(
        row({ kind: "task", ask: "Approve" }),
        "owner",
        "Alex",
        "Other",
      ),
    ).toBe(true);
  });

  it("fails when one word is missing", () => {
    expect(
      BeamAsks.matches(ask, "cut-over meridian", "Alex", "Kestrel Freight"),
    ).toBe(false);
  });

  it("is exported as matchesAsk too", () => {
    expect(matchesAsk(ask, "depot", "Alex", "Other")).toBe(true);
  });
});

describe("BeamAsks.groupName", () => {
  it("is the client's name, or Other", () => {
    expect(BeamAsks.groupName("kestrel", systemName)).toBe("Kestrel Freight");
    expect(BeamAsks.groupName(null, systemName)).toBe("Other");
  });
});

describe("BeamAsks.visible", () => {
  const rows = [
    row({ id: "1", ask: "Which day suits?" }, "kestrel"),
    row({ id: "2", ask: "Which queue first?" }, "meridian"),
    row({ id: "3", ask: "Should the notes move?" }),
  ];

  it("is empty before the host answered", () => {
    expect(BeamAsks.visible(null, filter)).toEqual({
      inScope: [],
      shown: [],
      answered: 0,
      hidden: 0,
    });
  });

  it("keeps the scope's asks and those that name no client", () => {
    const seen = BeamAsks.visible(rows, { ...filter, scope: "kestrel" });
    expect(seen.inScope.map((r) => r.item.id)).toEqual(["1", "3"]);
  });

  it("hides answered asks until the filter shows them, and counts them", () => {
    const answered = (item: WaitingItem) => (item.id === "2" ? "Sent" : null);
    const hiding = BeamAsks.visible(rows, { ...filter, answered });
    expect(hiding.shown.map((r) => r.item.id)).toEqual(["1", "3"]);
    expect(hiding.answered).toBe(1);
    expect(hiding.hidden).toBe(1);
    const showing = BeamAsks.visible(rows, {
      ...filter,
      answered,
      showAnswered: true,
    });
    expect(showing.shown).toHaveLength(3);
    expect(showing.hidden).toBe(0);
  });

  it("searches the system's name, and Other for an ask with no client", () => {
    expect(
      BeamAsks.visible(rows, { ...filter, query: "meridian" }).shown.map(
        (r) => r.item.id,
      ),
    ).toEqual(["2"]);
    expect(
      BeamAsks.visible(rows, { ...filter, query: "other" }).shown.map(
        (r) => r.item.id,
      ),
    ).toEqual(["3"]);
  });
});

describe("BeamAsks.groups", () => {
  it("orders clients as given, then others by key, then asks with no client", () => {
    const rows = [
      row({ id: "a" }),
      row({ id: "b" }, "zephyr"),
      row({ id: "c" }, "meridian"),
      row({ id: "d" }, "kestrel"),
      row({ id: "e" }, "acme"),
    ];
    expect(
      BeamAsks.groups(rows, ["meridian", "kestrel"]).map(([c]) => c),
    ).toEqual(["meridian", "kestrel", "acme", "zephyr", ""]);
  });

  it("puts each group's oldest ask first, and an ask with no time before the rest", () => {
    const rows = [
      row({ id: "new", since: "2026-03-12T08:00:00" }, "kestrel"),
      row({ id: "old", since: "2026-03-10T08:00:00" }, "kestrel"),
      row({ id: "none" }, "kestrel"),
    ];
    const [[, list]] = BeamAsks.groups(rows, []) as [[string, BeamRow[]]];
    expect(list.map((r) => r.item.id)).toEqual(["none", "old", "new"]);
  });
});
