import { expect, test } from "bun:test";
import { join } from "node:path";

import { ProcessCommands } from "./commands";
import { TestFolder } from "./tests/test-folder";

const commands = new ProcessCommands();

test("returns the output, and takes text or a file as input", async () => {
  const file = join(new TestFolder().path, "input");
  await Bun.write(file, "from a file");
  expect(await commands.run(["cat"], { input: { text: "typed" } })).toBe(
    "typed",
  );
  expect(await commands.run(["cat"], { input: { file } })).toBe("from a file");
});

test("writes the output to a file", async () => {
  const outputFile = join(new TestFolder().path, "output");
  await commands.run(["echo", "saved"], { outputFile });
  expect(await Bun.file(outputFile).text()).toBe("saved\n");
});

test("a failure names the program and not its arguments", () => {
  expect(commands.run(["/bin/sh", "-c", "exit 3"])).rejects.toThrow(
    /^sh exited with 3$/,
  );
});
