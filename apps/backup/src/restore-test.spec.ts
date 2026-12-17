import { expect, test } from "bun:test";
import { join } from "node:path";

import { RestoreTest } from "./restore-test";
import { Snapshots } from "./snapshot";
import { TasksCopy } from "./tasks-copy";
import { FakeCommands } from "./tests/fake-commands";
import { TestFolder } from "./tests/test-folder";

async function setUp() {
  const settings = new TestFolder().settings();
  const commands = new FakeCommands();
  const snapshots = new Snapshots(settings, new TasksCopy(commands, "docker"));
  const snapshot = await snapshots.take(new Date("2026-12-17T12:00:00Z"));
  const restore = new RestoreTest(commands, "docker", () => Promise.resolve());
  return { commands, restore, snapshot, tasks: settings.tasks };
}

test("restores into a container of its own, with the same image and no network", async () => {
  const { commands, restore, snapshot, tasks } = await setUp();
  await restore.run(snapshot, tasks);
  const started = commands.calls.find((call) => call[1] === "run") ?? [];
  expect(started).toContain("none");
  expect(started.at(-1)).toBe("postgres:17.6-alpine");
  const restored = commands.calls.find((call) => call.includes("pg_restore"));
  expect(restored).not.toContain("tasks-db");
});

test("gives up when the container never gets ready, and removes it", async () => {
  const { commands, restore, snapshot, tasks } = await setUp();
  commands.failOn = "pg_isready";
  expect(await restore.run(snapshot, tasks).catch(String)).toContain(
    "pg_isready",
  );
  expect(commands.count("rm")).toBe(1);
});

test("a copy without the task database fails when there is one to copy", async () => {
  const { restore, snapshot, tasks } = await setUp();
  const manifest = join(snapshot, "manifest.json");
  await Bun.write(manifest, JSON.stringify({ atlas: { agent: 2 } }));
  expect(restore.run(snapshot, tasks)).rejects.toThrow("no task database");
});
