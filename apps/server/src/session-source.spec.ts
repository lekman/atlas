// biome-ignore-all lint/correctness/noUnsafeOptionalChaining: baseline in architecture.json

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import {
  type Api,
  type AtlasDatabase,
  createApi,
  createSessionReader,
  dockedNote,
  listEvents,
  openDatabase,
  readDataset,
  type SessionReader,
  seedDataset,
} from "./index";
import * as schema from "./schema";
import { agent, sessionFile } from "./tests/session-fixtures";

describe("the session reader", () => {
  let directory: string;
  let database: AtlasDatabase;
  let api: Api;
  let reader: SessionReader;
  let alive: Set<number>;
  let clock: Date;
  let refreshes: number;
  let logged: string[];

  function makeReader() {
    const made = createSessionReader({
      directory,
      database,
      isAlive: (pid) => alive.has(pid),
      host: "test-host",
      forgetHours: 24,
      now: () => clock,
      log: (line) => logged.push(line),
    });
    made.subscribe(() => refreshes++);
    return made;
  }

  function write(pid: number, name: string, status: string, at = 1) {
    writeFileSync(
      join(directory, `${pid}.json`),
      sessionFile(pid, name, status, at),
    );
    alive.add(pid);
  }

  function agentById(id: string) {
    return readDataset(database).agents.find((each) => each.id === id);
  }

  function statusEvents() {
    return listEvents(database)
      .map((stored) => stored.event)
      .filter((event) => event.type === "status-change");
  }

  async function health() {
    const response = await api.handle(
      new Request("http://atlas.test/api/health"),
    );
    return (await response?.json()).sessions;
  }

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "atlas-sessions-"));
    database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    alive = new Set();
    clock = new Date("2026-10-24T09:00:00Z");
    refreshes = 0;
    logged = [];
    reader = makeReader();
    api = createApi({ database, version: "0.0.0-test", sessions: reader });
  });

  afterEach(() => {
    api.close();
    reader.stop();
    database.$client.close();
    rmSync(directory, { recursive: true, force: true });
  });

  test("maps busy, waiting and idle to running, waiting and idle", () => {
    write(11, "test-runner-1", "busy");
    write(12, "Portal", "waiting");
    write(13, "schema", "idle");
    reader.poll();
    expect(agentById("test-runner")).toMatchObject({
      status: "running",
      note: "Session busy",
    });
    expect(agentById("portal")).toMatchObject({
      status: "waiting",
      note: "Session waiting on you",
    });
    expect(agentById("schema")).toMatchObject({
      status: "idle",
      note: "Session idle",
    });
    expect(statusEvents()).toHaveLength(3);
  });

  test("records no event when nothing changed", () => {
    // Invoices is already running in the fixtures.
    write(11, "invoices", "busy");
    reader.poll();
    reader.poll();
    expect(statusEvents()).toHaveLength(0);
    write(11, "invoices", "idle");
    reader.poll();
    reader.poll();
    expect(statusEvents()).toHaveLength(1);
  });

  test("keeps a status the agent reported itself until its session changes", async () => {
    write(11, "schema", "idle");
    reader.poll();
    await api.handle(
      new Request("http://atlas.test/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "status-change",
          agentId: "schema",
          to: "blocked",
          text: "Waiting on the schema review",
        }),
      }),
    );
    reader.poll();
    expect(agentById("schema")?.status).toBe("blocked");
    write(11, "schema", "busy");
    reader.poll();
    expect(agentById("schema")?.status).toBe("running");
  });

  test("lets the most active of several sessions speak for one agent", () => {
    write(11, "schema-1", "idle", 50);
    write(12, "schema-2", "waiting", 10);
    write(13, "Schema", "waiting", 20);
    reader.poll();
    expect(agentById("schema")?.status).toBe("waiting");
    write(14, "schema-3", "busy", 5);
    reader.poll();
    expect(agentById("schema")?.status).toBe("running");
  });

  test("sets an agent offline when its file goes, or its process ends", () => {
    write(11, "test-runner", "busy");
    write(12, "portal", "idle");
    reader.poll();
    unlinkSync(join(directory, "11.json"));
    alive.delete(12);
    reader.poll();
    expect(agentById("test-runner")).toMatchObject({
      status: "idle",
      note: "Session offline",
    });
    expect(agentById("portal")).toMatchObject({
      status: "idle",
      note: "Session offline",
    });
    reader.poll();
    expect(
      statusEvents().filter((event) => event.text === "Session offline"),
    ).toHaveLength(2);
  });

  test("remembers across a restart which agents follow a session", () => {
    write(11, "test-runner", "busy");
    reader.poll();
    unlinkSync(join(directory, "11.json"));
    const restarted = makeReader();
    api.close();
    api = createApi({ database, version: "0.0.0-test", sessions: restarted });
    restarted.poll();
    expect(agentById("test-runner")?.note).toBe("Session offline");
  });

  test("keeps a live session's start, tool calls and latest call", () => {
    writeFileSync(
      join(directory, "13.json"),
      JSON.stringify({
        pid: 13,
        name: "schema",
        status: "busy",
        startedAt: Date.parse("2026-10-24T07:00:00Z"),
        toolCalls: 42,
        lastCallAt: Date.parse("2026-10-24T08:59:00Z"),
      }),
    );
    alive.add(13);
    reader.poll();
    expect(reader.agentSessions()?.get("schema")?.activity).toEqual({
      startedAt: "2026-10-24T07:00:00.000Z",
      toolCalls: 42,
      lastCallAt: "2026-10-24T08:59:00.000Z",
    });
  });

  test("knows nothing of agent sessions until a read has worked", () => {
    expect(reader.agentSessions()).toBeUndefined();
  });

  test("gives each agent's session state and since when, from Claude Code's change time", () => {
    const changed = Date.parse("2026-10-24T08:20:00Z");
    write(11, "schema", "idle", changed);
    write(12, "portal", "busy", 0);
    reader.poll();
    expect(reader.agentSessions()?.get("schema")).toMatchObject({
      state: "idle",
      since: "2026-10-24T08:20:00.000Z",
    });
    // Without a change time, the state counts from when the reader first saw it.
    expect(reader.agentSessions()?.get("portal")).toMatchObject({
      state: "busy",
      since: "2026-10-24T09:00:00.000Z",
    });
    clock = new Date("2026-10-24T09:05:00Z");
    reader.poll();
    expect(reader.agentSessions()?.get("portal")?.since).toBe(
      "2026-10-24T09:00:00.000Z",
    );
    expect(reader.agentSessions()?.has("release")).toBe(false);
  });

  test("gives a gone session the time it was first seen gone", () => {
    write(11, "schema", "busy", 1);
    reader.poll();
    alive.delete(11);
    clock = new Date("2026-10-24T09:03:00Z");
    reader.poll();
    clock = new Date("2026-10-24T09:20:00Z");
    reader.poll();
    expect(reader.agentSessions()?.get("schema")).toEqual({
      state: "offline",
      since: "2026-10-24T09:03:00.000Z",
    });
  });

  test("leaves agents with no session alone", () => {
    write(11, "invoices", "idle");
    reader.poll();
    const before = Dataset.parse(sampleDataset).agents.filter(
      (each) => each.id !== "invoices",
    );
    const after = readDataset(database).agents.filter(
      (each) => each.id !== "invoices",
    );
    expect(after).toEqual(before);
  });

  test("docks an unknown session at home, then forgets it", async () => {
    write(21, "Lighthouse keeper", "busy");
    reader.poll();
    const docked = agentById("session-lighthouse-keeper");
    expect(docked).toEqual({
      id: "session-lighthouse-keeper",
      name: "Lighthouse keeper",
      groupId: "upkeep",
      accountId: sampleDataset.accounts[0]?.id ?? "",
      host: "test-host",
      reach: "local",
      status: "running",
      workingOn: [],
      note: dockedNote,
      classification: sampleDataset.groups[0]?.classification ?? "internal",
      boundary: sampleDataset.groups[0]?.boundary ?? "",
    });
    expect(refreshes).toBe(1);
    expect(await health()).toMatchObject({ unknownDocked: 1, matched: 0 });

    alive.delete(21);
    clock = new Date("2026-10-24T10:00:00Z");
    reader.poll();
    expect(agentById("session-lighthouse-keeper")).toMatchObject({
      status: "idle",
      note: "Session offline",
    });
    clock = new Date("2026-10-25T09:59:00Z");
    reader.poll();
    expect(agentById("session-lighthouse-keeper")).toBeDefined();
    clock = new Date("2026-10-25T10:00:00Z");
    reader.poll();
    expect(agentById("session-lighthouse-keeper")).toBeUndefined();
    expect(refreshes).toBe(2);
    expect(readDataset(database).agents).toHaveLength(
      sampleDataset.agents.length,
    );
  });

  test("docks two sessions of one unknown name as one agent, and never reuses an id", () => {
    database
      .insert(schema.agents)
      .values({ ...agent("session-beacon", "Old beacon"), groupId: "go-live" })
      .run();
    write(21, "beacon", "idle", 5);
    write(22, "Beacon", "busy", 1);
    reader.poll();
    const docked = readDataset(database).agents.filter(
      (each) => each.note === dockedNote,
    );
    expect(docked).toHaveLength(1);
    expect(docked[0]).toMatchObject({
      id: "session-beacon-2",
      status: "running",
    });
  });

  test("removes a docked agent once its name is on the roster", () => {
    write(21, "lighthouse-2", "busy");
    reader.poll();
    expect(agentById("session-lighthouse-2")).toBeDefined();
    database
      .insert(schema.agents)
      .values(agent("lighthouse", "Lighthouse"))
      .run();
    reader.poll();
    expect(agentById("session-lighthouse-2")).toBeUndefined();
    expect(agentById("lighthouse")).toMatchObject({
      status: "running",
      note: "Session busy",
    });
  });

  test("counts an ambiguous session and changes nothing", async () => {
    database.insert(schema.agents).values(agent("harbour", "Pier")).run();
    database
      .insert(schema.agents)
      .values(agent("harbour-two", "Harbour"))
      .run();
    write(21, "harbour", "busy");
    reader.poll();
    expect(agentById("harbour")?.status).toBe("idle");
    expect(agentById("harbour-two")?.status).toBe("idle");
    expect(statusEvents()).toHaveLength(0);
    expect(await health()).toMatchObject({ ambiguous: 1, unknownDocked: 0 });
  });

  test("skips a malformed file and ignores everything that is not a session", async () => {
    write(11, "test-runner", "busy");
    writeFileSync(join(directory, "12.json"), '{"status":"bu');
    writeFileSync(join(directory, "13.abcdef.key"), "secret-ish");
    writeFileSync(join(directory, "notes.json"), "{}");
    reader.poll();
    expect(agentById("test-runner")?.status).toBe("running");
    expect(await health()).toEqual({
      source: "files",
      ok: true,
      files: 2,
      live: 1,
      matched: 1,
      unknownDocked: 0,
      ambiguous: 0,
      limited: 0,
      skipped: 1,
      lastReadAt: clock.toISOString(),
      error: null,
    });
  });

  test("reports a whole-format change in health and changes nothing", async () => {
    write(11, "test-runner", "busy");
    reader.poll();
    writeFileSync(
      join(directory, "11.json"),
      JSON.stringify({ pid: 11, name: "test-runner", state: "working" }),
    );
    reader.poll();
    expect(agentById("test-runner")?.status).toBe("running");
    const reported = await health();
    expect(reported).toMatchObject({ ok: false, files: 1, skipped: 1 });
    expect(reported.error).toContain("expected shape");
    expect(logged).toHaveLength(1);
    reader.poll();
    expect(logged).toHaveLength(1);
  });

  test("reports a folder it cannot read, and knows no agent session then", async () => {
    write(11, "schema", "idle");
    reader.poll();
    expect(reader.agentSessions()?.size).toBe(1);
    rmSync(directory, { recursive: true, force: true });
    reader.poll();
    expect(reader.agentSessions()).toBeUndefined();
    expect(await health()).toMatchObject({
      source: "files",
      ok: false,
      error: "the sessions folder cannot be read",
    });
  });

  test("health never names a session", async () => {
    write(21, "Lighthouse keeper", "busy");
    reader.poll();
    const text = JSON.stringify(await health());
    expect(text.toLowerCase()).not.toContain("lighthouse");
  });
});
