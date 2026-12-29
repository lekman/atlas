// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { createAgentActivity } from "./agent-activity";
import { connectSources, createApiContext } from "./api-context";
import type { BackupWatcher } from "./backup-watcher";
import { type AtlasDatabase, openDatabase } from "./database";
import type { GithubReader } from "./github-reader";
import type { IdleWatcher } from "./idle-with-work";
import type { SessionReader } from "./session-source";
import { listEvents, seedDataset } from "./store";

let database: AtlasDatabase;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

/** A source that counts connections and listeners, and can call them. */
function source() {
  const listeners = new Set<() => void>();
  let connected = 0;
  return {
    connect: () => {
      connected++;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    connected: () => connected,
    listening: () => listeners.size,
  };
}

describe("createApiContext", () => {
  test("fills in the defaults", () => {
    const context = createApiContext({
      database,
      version: "0.0.0-test",
      lookupNode: async () => undefined,
      lookupNodeName: async () => undefined,
    });
    expect(context.requireTokens).toBe(false);
    expect(context.fakeDevelopment).toBe(false);
    expect(context.overlay).toBeUndefined();
    expect(context.merged()).toBeUndefined();
    expect(context.read()).toEqual(sampleDataset);
  });

  test("S5: a new vessel does not inherit its predecessor's activity", () => {
    const api = createApiContext({ database, version: "test" });
    const launch = {
      type: "agent-launched",
      agentId: "probe",
      parentId: "invoices",
      name: "Probe",
      text: "Checking",
    } as const;
    api.record(launch);
    api.activity.set("probe", { activity: "editing", contextTokens: 456 });
    api.record({ type: "agent-returned", agentId: "probe", text: "Done" });
    api.record({ ...launch, name: "Replacement" });
    const vessel = api.served(api.read()).agents.find((a) => a.id === "probe");
    expect(vessel?.contextTokens).toBeUndefined();
    expect(api.activity.counts("probe")).toEqual({});
  });

  test("S5: expiry removes readings even for agents no longer listed", () => {
    let time = 0;
    const activity = createAgentActivity({ now: () => new Date(time) });
    activity.set("departed", { activity: "editing", contextTokens: 456 });
    time = 3_600_000;
    activity.overlay(sampleDataset);
    // A clock correction distinguishes deletion from hiding a stale value.
    time = 0;
    expect(activity.counts("departed")).toEqual({});
  });

  test("record stores an event and streams it", async () => {
    const context = createApiContext({ database, version: "0.0.0-test" });
    const response = context.streams.open(
      new Request("http://atlas.test/api/stream"),
    );
    const stored = context.record({
      type: "status-change",
      agentId: "release",
      to: "waiting",
      text: "Waiting for the release window",
    });
    expect(listEvents(database)).toEqual([stored]);
    const reader = response.body!.getReader();
    let text = "";
    try {
      while (!text.includes(`id: ${stored.sequence}\n`)) {
        const { value, done } = await reader.read();
        if (done) break;
        text += new TextDecoder().decode(value);
      }
    } finally {
      context.streams.closeAll();
    }
    expect(text).toContain(`id: ${stored.sequence}\n`);
  });
});

describe("connectSources", () => {
  test("connects each source, listens for changes, and stops listening", () => {
    const github = source();
    const sessions = source();
    const idle = source();
    const roster = source();
    const context = createApiContext({
      database,
      version: "0.0.0-test",
      github: github as unknown as GithubReader,
      sessions: sessions as unknown as SessionReader,
      idle: idle as unknown as IdleWatcher,
      roster,
    });
    const stop = connectSources(context);
    for (const each of [github, sessions, idle])
      expect(each.connected()).toBe(1);
    for (const each of [github, sessions, idle, roster])
      expect(each.listening()).toBe(1);
    stop();
    for (const each of [github, sessions, idle, roster])
      expect(each.listening()).toBe(0);
  });

  test("connects the backup watcher, and stops it with the rest", () => {
    let connected = 0;
    let stopped = 0;
    const backup = {
      connect: () => (connected += 1),
      stop: () => (stopped += 1),
    } as unknown as BackupWatcher;
    const stop = connectSources(
      createApiContext({ database, version: "0.0.0-test", backup }),
    );
    expect([connected, stopped]).toEqual([1, 0]);
    stop();
    expect(stopped).toBe(1);
  });
});
