// biome-ignore-all lint/correctness/noUnsafeOptionalChaining: baseline in architecture.json

import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase, seedDataset } from "./index";
import type { Roster, RosterMachines } from "./roster-file";
import { createRosterSource } from "./roster-source";

const roster: Roster = {
  commander: "Lead",
  machine: "server",
  agents: [
    {
      name: "Ops Desk",
      client: "Kestrel Freight",
      machine: "server",
      owns: ["the ops desk"],
    },
    { name: "Field Laptop", client: "Halcyon Labs", machine: "macbook" },
    { name: "Nobody's", client: "Unknown Client", machine: "server" },
  ],
};

const machines: RosterMachines = {
  server: { host: "Mac mini", account: "claude-work", reach: "ssh" },
  macbook: { host: "MacBook", reach: "local" },
};

describe("createRosterSource", () => {
  test("reads the file, tells listeners once, and skips an unchanged file", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const dir = mkdtempSync(join(tmpdir(), "roster-"));
    const path = join(dir, "commander.json");
    writeFileSync(path, JSON.stringify(roster));
    const source = createRosterSource({
      path,
      machines,
      database,
      log: () => undefined,
    });
    let changes = 0;
    source.subscribe(() => changes++);
    source.poll();
    source.poll();
    expect(changes).toBe(1);
    expect(source.health().ok).toBe(true);
    expect(source.hostName()).toBe("Mac mini");
  });

  test("says so when the file is not a roster", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const dir = mkdtempSync(join(tmpdir(), "roster-"));
    const path = join(dir, "commander.json");
    writeFileSync(path, '{"agents": 3}');
    const source = createRosterSource({
      path,
      machines,
      database,
      log: () => undefined,
    });
    source.poll();
    expect(source.health().ok).toBe(false);
  });

  test("logs a file that is not JSON once, and keeps the reason in health", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const dir = mkdtempSync(join(tmpdir(), "roster-"));
    const path = join(dir, "commander.json");
    writeFileSync(path, "{ not json");
    const lines: unknown[][] = [];
    const source = createRosterSource({
      path,
      machines,
      database,
      log: (...parts) => lines.push(parts),
    });
    source.poll();
    source.poll();
    expect(lines).toHaveLength(1);
    expect(lines[0]?.[0]).toBe(`roster: ${path} could not be read`);
    expect((lines[0]?.[1] as Error).cause).toBeInstanceOf(SyntaxError);
    expect(source.health()).toMatchObject({
      ok: false,
      error:
        "the roster could not be read: Error: the roster is not valid JSON",
    });
  });
});
