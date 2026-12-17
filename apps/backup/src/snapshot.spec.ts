import { expect, test } from "bun:test";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

import { Snapshots } from "./snapshot";
import { TasksCopy } from "./tasks-copy";
import { FakeCommands } from "./tests/fake-commands";
import { TestFolder } from "./tests/test-folder";

const now = new Date("2026-12-17T12:00:00Z");

test("a snapshot holds both databases and the rows they had, readable by its owner only", async () => {
  const settings = new TestFolder().settings();
  const copy = new TasksCopy(new FakeCommands(), "docker");
  const folder = await new Snapshots(settings, copy).take(now);
  expect((await readdir(folder)).sort()).toEqual([
    "atlas.db",
    "manifest.json",
    "tasks.dump",
  ]);
  expect(await Bun.file(join(folder, "manifest.json")).json()).toEqual({
    takenAt: now.toISOString(),
    atlas: { agent: 2 },
    tasks: { "public.client": 5, "public.dashboard_item": 1200 },
  });
  expect((await stat(folder)).mode & 0o777).toBe(0o700);
});

test("cleaning up leaves folders it did not make", async () => {
  const settings = new TestFolder().settings();
  const copy = new TasksCopy(new FakeCommands(), "docker");
  const snapshots = new Snapshots(settings, copy);
  await snapshots.take(new Date("2026-01-01T12:00:00Z"));
  await snapshots.take(now);
  const folder = join(settings.folder, "snapshots");
  await Bun.write(join(folder, "by-hand", "atlas.db"), "kept");
  await snapshots.prune(now);
  expect((await readdir(folder)).sort()).toEqual([
    "2026-12-17T12-00-00Z",
    "by-hand",
  ]);
});

test("a half-done copy from a killed run is deleted by the next one", async () => {
  const settings = new TestFolder().settings();
  const copy = new TasksCopy(new FakeCommands(), "docker");
  const folder = join(settings.folder, "snapshots");
  await Bun.write(join(folder, "2026-12-17T11-00-00Z.unfinished", "x"), "half");
  await new Snapshots(settings, copy).take(now);
  expect(await readdir(folder)).toEqual(["2026-12-17T12-00-00Z"]);
});
