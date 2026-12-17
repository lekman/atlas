import { expect, test } from "bun:test";
import { join } from "node:path";

import { StatusFile } from "./status-file";
import { TestFolder } from "./tests/test-folder";

test("keeps the last good times and starts each run without failures", async () => {
  const file = new StatusFile(
    join(new TestFolder().path, "new", "status.json"),
  );
  expect(await file.read()).toEqual({ failures: [] });
  await file.write({ snapshotAt: "2026-12-17", failures: ["snapshot: full"] });
  expect(await file.read()).toEqual({ snapshotAt: "2026-12-17", failures: [] });
});
