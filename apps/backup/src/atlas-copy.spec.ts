import { expect, test } from "bun:test";
import { join } from "node:path";

import { AtlasCopy } from "./atlas-copy";
import { TestFolder } from "./tests/test-folder";

test("copies a database another connection has open, with the rows still in its WAL file", () => {
  const folder = new TestFolder();
  const copy = join(folder.path, "copy.db");
  AtlasCopy.take(folder.atlas, copy);
  folder.live.run("INSERT INTO agent VALUES ('later')");
  expect(AtlasCopy.check(copy)).toEqual({ agent: 2 });
});

test("a damaged copy does not pass", async () => {
  const path = join(new TestFolder().path, "damaged.db");
  await Bun.write(path, "not a database, only some text that is long enough");
  expect(() => AtlasCopy.check(path)).toThrow();
});

test("an empty database does not pass", async () => {
  const path = join(new TestFolder().path, "empty.db");
  await Bun.write(path, "");
  expect(() => AtlasCopy.check(path)).toThrow("no tables");
});
