import { expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { BackupRun } from "./backup-run";
import { FakeCommands } from "./tests/fake-commands";
import { TestFolder } from "./tests/test-folder";

const noon = new Date("2026-12-17T12:00:00Z");
const hoursLater = (hours: number) =>
  new Date(noon.getTime() + hours * 3_600_000);

function setUp() {
  const folder = new TestFolder();
  const commands = new FakeCommands();
  const settings = folder.settings();
  return { folder, commands, settings, run: new BackupRun(settings, commands) };
}

test("the first run takes a snapshot, sends it off the machine and proves it restores", async () => {
  const { commands, folder, run } = setUp();
  const at = noon.toISOString();
  expect(await run.run(noon)).toEqual({
    ranAt: at,
    snapshotAt: at,
    offsiteAt: at,
    restoreTestedAt: at,
    offsite: true,
    failures: [],
  });
  expect(
    (await readdir(join(folder.path, "offsite", "2026-12-17"))).sort(),
  ).toEqual(["atlas.db.age", "manifest.json.age", "tasks.dump.age"]);
  expect(commands.count("rm")).toBe(1);
});

test("the private key goes in as input and never as an argument", async () => {
  const { commands, run } = setUp();
  await run.run(noon);
  expect(commands.calls.flat()).not.toContain("the private key\n");
  expect(commands.inputs).toContainEqual({ text: "the private key\n" });
});

test("the next hour takes only a snapshot; the next day also sends; the next week also tests", async () => {
  const { commands, run } = setUp();
  await run.run(noon);
  const counts = () => [
    commands.count("pg_dump"),
    commands.count("--encrypt"),
    commands.count("pg_restore"),
  ];
  await run.run(hoursLater(1));
  expect(counts()).toEqual([2, 3, 1]);
  await run.run(hoursLater(24));
  expect(counts()).toEqual([3, 6, 1]);
  await run.run(hoursLater(7 * 24));
  expect(counts()).toEqual([4, 9, 2]);
});

test("a failed dump leaves no snapshot behind and deletes no old one", async () => {
  const { commands, run, settings } = setUp();
  await run.run(noon);
  commands.failOn = "pg_dump";
  const status = await run.run(hoursLater(60 * 24));
  expect(status.failures).toContain("snapshot: pg_dump exited with 1");
  expect(status.snapshotAt).toBe(noon.toISOString());
  expect(await readdir(join(settings.folder, "snapshots"))).toEqual([
    "2026-12-17T12-00-00Z",
  ]);
});

test("a failed off-site copy is reported, and tried again the next hour", async () => {
  const { commands, run } = setUp();
  commands.failOn = "--encrypt";
  const failed = await run.run(noon);
  expect(failed.failures[0]).toBe("off-site copy: --encrypt exited with 1");
  expect(failed.offsiteAt).toBeUndefined();
  commands.failOn = undefined;
  expect((await run.run(hoursLater(1))).failures).toEqual([]);
});

test("a copy that is still waiting to upload is not off-site until a later run sees it sent", async () => {
  const { commands, run } = setUp();
  commands.uploads = "uploaded\nwaiting\nuploaded\n";
  expect((await run.run(noon)).offsiteAt).toBeUndefined();
  commands.uploads = "uploaded\nuploaded\nuploaded\n";
  const later = hoursLater(1);
  expect((await run.run(later)).offsiteAt).toBe(later.toISOString());
  expect(commands.count("--encrypt")).toBe(3);
});

test("a copy that lost rows fails the restore test, and its container still goes", async () => {
  const { commands, run } = setUp();
  commands.restoredRows = "public.client 5\npublic.dashboard_item 0\n";
  const status = await run.run(noon);
  expect(status.failures[0]).toContain("0 rows in public.dashboard_item");
  expect(status.restoreTestedAt).toBeUndefined();
  expect(commands.count("rm")).toBe(1);
});

test("without an off-site copy, the snapshot itself is tested", async () => {
  const { commands, settings } = setUp();
  const { offsite: _, ...local } = settings;
  const status = await new BackupRun(local, commands).run(noon);
  expect(status.failures).toEqual([]);
  expect(status.offsiteAt).toBeUndefined();
  expect(status.offsite).toBe(false);
  expect(commands.count("pg_restore")).toBe(1);
});

test("a restore test that fails is tried again every run until one works", async () => {
  const { commands, run } = setUp();
  await run.run(noon);
  commands.failOn = "pg_restore";
  const failed = await run.run(hoursLater(1), true);
  expect(failed.restoreTestedAt).toBeUndefined();
  expect((await run.run(hoursLater(2))).failures[0]).toContain("restore test");
  commands.failOn = undefined;
  const mended = hoursLater(3);
  expect((await run.run(mended)).restoreTestedAt).toBe(mended.toISOString());
});

test("old off-site copies stay until the day's new one is there", async () => {
  const { commands, folder, run } = setUp();
  await run.run(noon);
  const days = () => readdir(join(folder.path, "offsite"));
  await run.run(hoursLater(24));
  commands.failOn = "--encrypt";
  const failed = await run.run(hoursLater(40 * 24));
  expect(failed.failures).toEqual(["off-site copy: --encrypt exited with 1"]);
  expect(await days()).toContain("2026-12-18");
  commands.failOn = undefined;
  await run.run(hoursLater(40 * 24 + 1));
  expect(await days()).not.toContain("2026-12-18");
});
