// biome-ignore-all lint/plugin/@lekman/biome-config/promise-catch-fallback: baseline in architecture.json
import { expect, test } from "bun:test";
import { join } from "node:path";

import { RunLock } from "./run-lock";
import { TestFolder } from "./tests/test-folder";

test("a second run waits its time and gives up, and the next one gets the lock", async () => {
  const path = join(new TestFolder().path, "backups", "run.lock");
  await RunLock.hold(path, async () => {
    const second = RunLock.hold(path, async () => "ran", 1);
    expect(second).rejects.toThrow("locked");
    await second.catch(() => undefined);
  });
  expect(await RunLock.hold(path, async () => "ran", 1)).toBe("ran");
});

test("a run that fails lets go of the lock", async () => {
  const path = join(new TestFolder().path, "run.lock");
  const failed = RunLock.hold(path, () => Promise.reject(new Error("no")));
  expect(failed).rejects.toThrow("no");
  await failed.catch(() => undefined);
  expect(await RunLock.hold(path, async () => "ran", 1)).toBe("ran");
});
