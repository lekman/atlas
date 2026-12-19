// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Roster } from "./roster";

const words = {
  running: "underway",
  watching: "scanning",
  waiting: "hailing you",
  blocked: "adrift",
  error: "hull fault",
  idle: "docked",
} as const;

describe("Roster", () => {
  it("lists every agent but small craft, the ones that need the reader first", () => {
    const rows = Roster.rows(sampleDataset, words);
    expect(rows).toHaveLength(
      sampleDataset.agents.filter((a) => !a.parentId).length,
    );
    const rank = (s: string) =>
      ["waiting", "blocked", "error", "running", "watching", "idle"].indexOf(s);
    for (let i = 1; i < rows.length; i++)
      expect(rank(rows[i]!.status)).toBeGreaterThanOrEqual(
        rank(rows[i - 1]!.status),
      );
    expect(
      rows.every((r) => r.word === words[r.status] && r.system.length > 0),
    ).toBe(true);
  });

  it("carries the name a ship chose beside its agent's own", () => {
    const agent = sampleDataset.agents.find((a) => !a.parentId)!;
    const rows = Roster.rows(
      {
        ...sampleDataset,
        agents: sampleDataset.agents.map((a) =>
          a === agent ? { ...a, shipName: "Measure Twice" } : a,
        ),
      },
      words,
    );
    expect(rows.find((r) => r.id === agent.id)).toMatchObject({
      name: agent.name,
      ship: "Measure Twice",
    });
    expect(rows.filter((r) => r.ship)).toHaveLength(1);
  });

  it("keeps to the system in scope", () => {
    const client = sampleDataset.clients[0]!.id;
    const groups = new Set(
      sampleDataset.groups
        .filter((g) => g.clientId === client)
        .map((g) => g.id),
    );
    const rows = Roster.rows(sampleDataset, words, client);
    expect(rows).toHaveLength(
      sampleDataset.agents.filter((a) => !a.parentId && groups.has(a.groupId))
        .length,
    );
  });

  it("leaves idle ships out only when asked", () => {
    const rows = Roster.rows(sampleDataset, words);
    const idle = rows.filter((r) => r.status === "idle").length;
    expect(idle).toBeGreaterThan(0);
    expect(Roster.shown(rows, false)).toEqual(rows);
    expect(Roster.shown(rows, true)).toHaveLength(rows.length - idle);
    expect(Roster.shown(rows, true).some((r) => r.status === "idle")).toBe(
      false,
    );
  });

  it("groups the rows under one heading per status, in roster order", () => {
    const rows = Roster.rows(sampleDataset, words);
    const groups = Roster.groups(rows);
    expect(groups.flatMap((g) => g.rows)).toEqual(rows);
    expect(new Set(groups.map((g) => g.status)).size).toBe(groups.length);
    for (const g of groups) {
      expect(g.word).toBe(words[g.status]);
      expect(g.rows.every((r) => r.status === g.status)).toBe(true);
    }
    expect(Roster.groups([])).toEqual([]);
  });

  it("is five rows high, and adds the headings above the first five when grouped", () => {
    const size = { row: 34, heading: 20, gap: 4, shown: 5 };
    expect(Roster.height(null, size)).toBe(5 * 34 + 4 * 4);
    const rows = Roster.rows(sampleDataset, words);
    const make = (status: "waiting" | "idle", n: number) => ({
      status,
      word: words[status],
      rows: rows.slice(0, n),
    });
    // Two waiting and three of eight idle: two headings, five rows, gaps inside each group.
    expect(Roster.height([make("waiting", 2), make("idle", 8)], size)).toBe(
      20 + 2 * 34 + 4 + 20 + 3 * 34 + 2 * 4,
    );
    // A third group below the fifth ship adds nothing.
    const three = [make("waiting", 5), make("idle", 2)];
    expect(Roster.height(three, size)).toBe(20 + 5 * 34 + 4 * 4);
  });
});
