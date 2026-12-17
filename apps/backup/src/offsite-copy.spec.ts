import { expect, test } from "bun:test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { OffsiteCopy } from "./offsite-copy";
import { FakeCommands } from "./tests/fake-commands";
import { TestFolder } from "./tests/test-folder";

async function setUp() {
  const { path } = new TestFolder();
  const snapshot = join(path, "snapshot");
  const opened = join(path, "opened");
  await mkdir(opened);
  await Bun.write(join(snapshot, "atlas.db"), "atlas");
  await Bun.write(join(snapshot, "manifest.json"), "{}");
  const copy = new OffsiteCopy(new FakeCommands(), "age", {
    folder: join(path, "offsite"),
    recipient: "age1example",
    identityCommand: ["print-identity"],
  });
  return { path, snapshot, opened, copy };
}

test("a day counts as sent only when its manifest, the last file, is there", async () => {
  const { copy, path, snapshot } = await setUp();
  await Bun.write(join(path, "offsite", "2026-12-17", "atlas.db.age"), "half");
  expect(await copy.has("2026-12-17")).toBe(false);
  await copy.put(snapshot, "2026-12-17");
  expect(await copy.has("2026-12-17")).toBe(true);
});

test("opens the newest whole day and passes over a half-written one", async () => {
  const { copy, path, snapshot, opened } = await setUp();
  await copy.put(snapshot, "2026-12-16");
  await Bun.write(join(path, "offsite", "2026-12-17", "atlas.db.age"), "half");
  expect(await copy.openNewest(opened)).toBe("2026-12-16");
  expect(await Bun.file(join(opened, "atlas.db")).text()).toBe("atlas");
});

test("an empty file is not a copy", async () => {
  const { copy, snapshot } = await setUp();
  await Bun.write(join(snapshot, "atlas.db"), "");
  expect(copy.put(snapshot, "2026-12-17")).rejects.toThrow("is empty");
});
