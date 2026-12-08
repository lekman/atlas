import { applyEvent, type AtlasEvent } from "@atlas/core";
import { busyDataset, sampleDataset, sampleScript } from "@atlas/fixtures";
import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

import {
  appendEvent,
  EventRejected,
  isEmpty,
  listEvents,
  openDatabase,
  readDataset,
  readSeedFile,
  seedDataset,
  type AtlasDatabase,
} from "../src";

const scriptedEvents = sampleScript.filter(
  (step): step is AtlasEvent => step.type !== "reset",
);
function firstOf<Type extends AtlasEvent["type"]>(type: Type) {
  const found = scriptedEvents.find((event) => event.type === type);
  if (!found) throw new Error(`the scripted day has no ${type} event`);
  return found as Extract<AtlasEvent, { type: Type }>;
}
const answer = firstOf("question-answered");
const launch = firstOf("agent-launched");

let database: AtlasDatabase;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

describe("the store", () => {
  test("reads back exactly the dataset it was seeded with", () => {
    expect(readDataset(database)).toEqual(sampleDataset);
  });

  test("reads back workstreams, and the items grouped under them", () => {
    const busy = openDatabase(":memory:");
    seedDataset(busy, busyDataset);
    const read = readDataset(busy);
    expect(read).toEqual(busyDataset);
    expect(read.workstreams.length).toBeGreaterThan(10);
    expect(read.items.some((item) => item.workstreamId)).toBe(true);
    expect(read.items.some((item) => !item.workstreamId)).toBe(true);
  });

  test("reads a dataset with no workstreams", () => {
    const none = openDatabase(":memory:");
    const plain = {
      ...sampleDataset,
      workstreams: [],
      items: sampleDataset.items.map(({ workstreamId: _, ...item }) => item),
    };
    seedDataset(none, plain);
    expect(readDataset(none)).toEqual(plain);
  });

  test("an empty database says so, and seeding twice is refused", () => {
    expect(isEmpty(openDatabase(":memory:"))).toBe(true);
    expect(isEmpty(database)).toBe(false);
    expect(() => seedDataset(database, sampleDataset)).toThrow(
      "already holds records",
    );
  });

  test("the scripted day leaves the database where the model says", () => {
    let expected = sampleDataset;
    for (const event of scriptedEvents) {
      appendEvent(database, event);
      expected = applyEvent(expected, event);
    }
    expect(readDataset(database)).toEqual(expected);
    expect(listEvents(database)).toHaveLength(scriptedEvents.length);
  });

  test("the log is in order and reads from a sequence", () => {
    const first = appendEvent(database, scriptedEvents[0]);
    const second = appendEvent(database, scriptedEvents[1]);
    expect(second.sequence).toBeGreaterThan(first.sequence);
    expect(listEvents(database, first.sequence)).toEqual([second]);
  });

  test("an event about a missing agent is refused and not logged", () => {
    expect(() =>
      appendEvent(database, {
        type: "status-change",
        agentId: "nobody",
        to: "idle",
        text: "Gone",
      }),
    ).toThrow(EventRejected);
    expect(listEvents(database)).toHaveLength(0);
  });

  test("a question cannot be answered twice", () => {
    appendEvent(database, answer);
    expect(() => appendEvent(database, answer)).toThrow("already answered");
    expect(listEvents(database)).toHaveLength(1);
  });

  test("a launch adds a vessel and its return removes it", () => {
    appendEvent(database, launch);
    expect(
      readDataset(database).agents.find((agent) => agent.id === launch.agentId),
    ).toMatchObject({ parentId: launch.parentId, status: "running" });
    appendEvent(database, {
      type: "agent-returned",
      agentId: launch.agentId,
      text: "Done",
    });
    expect(readDataset(database)).toEqual(sampleDataset);
    expect(listEvents(database)).toHaveLength(2);
  });

  test("a launch from a missing parent, or onto a taken id, is refused", () => {
    const refusalOf = (input: unknown) => {
      try {
        appendEvent(database, input);
      } catch (error) {
        if (error instanceof EventRejected) return error.reason;
        throw error;
      }
      return "stored";
    };
    expect(refusalOf({ ...launch, parentId: "nobody" })).toBe("missing");
    expect(refusalOf({ ...launch, agentId: "release" })).toBe("conflict");
    expect(refusalOf({ ...launch, workingOn: ["nothing"] })).toBe("missing");
    expect(refusalOf(launch)).toBe("stored");
    expect(
      refusalOf({ ...launch, agentId: "deeper", parentId: launch.agentId }),
    ).toBe("conflict");
    expect(listEvents(database)).toHaveLength(1);
  });

  test("only a launched vessel can return", () => {
    const back = (agentId: string) => () =>
      appendEvent(database, { type: "agent-returned", agentId, text: "Back" });
    expect(back("nobody")).toThrow("no agent nobody");
    expect(back("schema")).toThrow("schema is not a launched vessel");
    expect(listEvents(database)).toHaveLength(0);
  });

  test("an event that does not match the model is refused", () => {
    expect(() => appendEvent(database, { type: "status-change" })).toThrow();
    expect(listEvents(database)).toHaveLength(0);
  });
});

describe("a database from before a migration", () => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-upgrade-"));
  afterAll(() => rmSync(directory, { recursive: true, force: true }));

  /**
   * A database built with the migrations as they were before `tag`: the
   * files and a journal that end just before it.
   */
  function databaseBefore(tag: string): { path: string; old: Database } {
    const migrations = join(import.meta.dir, "..", "drizzle");
    const before = join(directory, tag, "drizzle");
    cpSync(migrations, before, { recursive: true });
    const journalPath = join(before, "meta", "_journal.json");
    const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
      entries: Array<{ idx: number; tag: string }>;
    };
    const cut = journal.entries.find((entry) => entry.tag === tag);
    if (!cut) throw new Error(`no migration ${tag}`);
    for (const entry of journal.entries)
      if (entry.idx >= cut.idx) rmSync(join(before, `${entry.tag}.sql`));
    journal.entries = journal.entries.filter((entry) => entry.idx < cut.idx);
    writeFileSync(journalPath, JSON.stringify(journal));

    const path = join(directory, tag, "atlas.db");
    const old = new Database(path, { create: true });
    migrate(drizzle({ client: old }), { migrationsFolder: before });
    old.run(
      "INSERT INTO clients (id, classification, boundary, name, home) VALUES ('ashgrove', 'internal', 'home-server', 'Ashgrove Consulting', 1)",
    );
    return { path, old };
  }

  test("keeps its records when the workstreams migration runs", () => {
    const { path, old } = databaseBefore("0002_workstreams");
    old.run(
      "INSERT INTO items (id, classification, boundary, client_id, title, state, priority) VALUES ('send-invoices', 'internal', 'home-server', 'ashgrove', 'Send October invoices', 'doing', 'high')",
    );
    old.close();

    const upgraded = readDataset(openDatabase(path));
    expect(upgraded.workstreams).toEqual([]);
    expect(upgraded.items).toEqual([
      {
        id: "send-invoices",
        classification: "internal",
        boundary: "home-server",
        clientId: "ashgrove",
        title: "Send October invoices",
        state: "doing",
        priority: "high",
      },
    ]);
  });

  test("keeps its agents, none of them a vessel, when the launch vessels migration runs", () => {
    const { path, old } = databaseBefore("0003_launch_vessels");
    old.run(
      "INSERT INTO accounts (id, label, runtime) VALUES ('launchd', 'Script · launchd', 'script')",
    );
    old.run(
      "INSERT INTO agent_groups (id, classification, boundary, client_id, name) VALUES ('upkeep', 'internal', 'home-server', 'ashgrove', 'Upkeep')",
    );
    old.run(
      "INSERT INTO agents (id, classification, boundary, group_id, name, account_id, host, reach, status, working_on, note) VALUES ('tracker-sync', 'internal', 'home-server', 'upkeep', 'Tracker sync', 'launchd', 'Mac mini', 'local', 'running', '[]', 'Every 15 minutes')",
    );
    old.close();

    const [agent] = readDataset(openDatabase(path)).agents;
    expect(agent?.id).toBe("tracker-sync");
    expect(agent && "parentId" in agent).toBe(false);
  });
});

describe("a seed file", () => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-seed-"));
  afterAll(() => rmSync(directory, { recursive: true, force: true }));

  test("is read and checked against the model", async () => {
    const path = join(directory, "seed.json");
    await Bun.write(path, JSON.stringify(sampleDataset));
    const empty = openDatabase(":memory:");
    seedDataset(empty, await readSeedFile(path));
    expect(readDataset(empty)).toEqual(sampleDataset);
  });

  test("written before workstreams existed, is still read", async () => {
    const path = join(directory, "older.json");
    const { workstreams: _, ...older } = sampleDataset;
    await Bun.write(path, JSON.stringify(older));
    expect((await readSeedFile(path)).workstreams).toEqual([]);
  });

  test("is refused when missing or not a dataset", async () => {
    const path = join(directory, "broken.json");
    await Bun.write(path, JSON.stringify({ clients: "none" }));
    await expect(readSeedFile(path)).rejects.toThrow();
    await expect(readSeedFile(join(directory, "absent.json"))).rejects.toThrow(
      "no seed file",
    );
  });
});
