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
});
