import { expect, test } from "bun:test";
import { join } from "node:path";

import { ProcessCommands } from "./commands";
import { FakeCommands } from "./tests/fake-commands";
import { TestFolder } from "./tests/test-folder";
import { UploadCheck } from "./upload-check";

function check(states: string) {
  const commands = new FakeCommands();
  commands.uploads = states;
  return new UploadCheck(commands);
}

test("is sent only when iCloud has every file", async () => {
  expect(await check("uploaded\nuploaded\n").sent(["a", "b"])).toBe(true);
  expect(await check("uploaded\nwaiting\n").sent(["a", "b"])).toBe(false);
});

test("an answer for fewer files, or no files at all, is not sent", async () => {
  expect(await check("uploaded\n").sent(["a", "b"])).toBe(false);
  expect(await check("").sent([])).toBe(false);
});

test.if(process.platform === "darwin")(
  "macOS answers for a file that iCloud does not handle",
  async () => {
    const file = join(new TestFolder().path, "a file");
    await Bun.write(file, "text");
    expect(await new UploadCheck(new ProcessCommands()).sent([file])).toBe(
      true,
    );
  },
);
