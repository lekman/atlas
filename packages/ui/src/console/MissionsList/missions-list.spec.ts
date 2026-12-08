import { describe, expect, it } from "bun:test";

import type { WorkItem } from "../../sidebar/worklist/model";
import { matchesQuery, MissionsListRules, taskKey } from "./missions-list";

let n = 0;
const task = (more: Partial<WorkItem> = {}): WorkItem => ({
  ref: `db:${++n}`,
  customer: "kestrel",
  title: `Task ${n}`,
  order: n,
  band: "today",
  day: "2026-03-12",
  ...more,
});
const names: Record<string, string> = {
  kestrel: "Kestrel Freight",
  meridian: "Meridian Labs",
};
const systemName = (system: string) => names[system] ?? system;
const noFilter = { done: false, waiting: false };

describe("MissionsListRules.taskKey", () => {
  it("is the ref, else the title", () => {
    expect(MissionsListRules.taskKey(task({ ref: "db:7" }))).toBe("db:7");
    expect(
      MissionsListRules.taskKey(
        task({ ref: undefined, title: "Only a title" }),
      ),
    ).toBe("Only a title");
  });

  it("is also exported under its old name", () => {
    expect(taskKey(task({ ref: "db:8" }))).toBe("db:8");
  });
});

describe("MissionsListRules.matchesQuery", () => {
  const scanner = task({ title: "Cut over to the scanner API", key: "KF-301" });

  it("matches every task when there are no words", () => {
    expect(MissionsListRules.matchesQuery(scanner, "  ", "Kestrel")).toBe(true);
  });

  it("needs every word in the title, the ticket or the system, in any case", () => {
    expect(MissionsListRules.matchesQuery(scanner, "SCANNER kf-301", "")).toBe(
      true,
    );
    expect(
      MissionsListRules.matchesQuery(scanner, "kestrel api", "Kestrel Freight"),
    ).toBe(true);
    expect(MissionsListRules.matchesQuery(scanner, "scanner depot", "")).toBe(
      false,
    );
  });

  it("is also exported under its old name", () => {
    expect(matchesQuery(scanner, "scanner", "")).toBe(true);
  });
});

describe("MissionsListRules.counts", () => {
  it("counts done tasks, and open tasks waiting on a merge or a release", () => {
    const tasks = [
      task({ done: true }),
      task({ done: true, flags: ["merged"] }),
      task({ flags: ["approved"] }),
      task({ flags: ["merged"] }),
      task(),
    ];
    expect(MissionsListRules.counts(tasks)).toEqual({ done: 2, waiting: 2 });
  });
});

describe("MissionsListRules.visible", () => {
  const open = task({ title: "Open work" });
  const done = task({ title: "Done work", done: true });
  const waiting = task({ title: "Waiting work", flags: ["approved"] });
  const other = task({ title: "Other work", customer: "meridian" });
  const all = [open, done, waiting, other];

  it("hides done and waiting tasks when the filter is off", () => {
    expect(MissionsListRules.visible(all, noFilter, "", systemName)).toEqual([
      open,
      other,
    ]);
  });

  it("shows done or waiting tasks when the filter asks for them", () => {
    expect(
      MissionsListRules.visible(
        all,
        { done: true, waiting: false },
        "",
        systemName,
      ),
    ).toEqual([open, done, other]);
    expect(
      MissionsListRules.visible(
        all,
        { done: false, waiting: true },
        "",
        systemName,
      ),
    ).toEqual([open, waiting, other]);
  });

  it("searches by the system's name", () => {
    expect(
      MissionsListRules.visible(all, noFilter, "meridian", systemName),
    ).toEqual([other]);
  });
});

describe("MissionsListRules.scopeTitle", () => {
  it("names the range's scope", () => {
    expect(MissionsListRules.scopeTitle("today")).toBe("Today's scope");
    expect(MissionsListRules.scopeTitle("tomorrow")).toBe("Tomorrow's scope");
    expect(MissionsListRules.scopeTitle("backlog")).toBe("Backlog");
  });
});

describe("MissionsListRules.toggleFold", () => {
  it("folds an open system and opens a folded one, without changing the old set", () => {
    const folded = new Set(["kestrel"]);
    expect([...MissionsListRules.toggleFold(folded, "meridian")]).toEqual([
      "kestrel",
      "meridian",
    ]);
    expect([...MissionsListRules.toggleFold(folded, "kestrel")]).toEqual([]);
    expect([...folded]).toEqual(["kestrel"]);
  });
});
