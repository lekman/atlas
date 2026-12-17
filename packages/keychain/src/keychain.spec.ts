import { expect, test } from "bun:test";

import { Keychain, type Security } from "./keychain";

/** A Keychain in memory that takes the same commands, and keeps what it was run with. */
function fake({ keeps = true, exitCode = 0 } = {}) {
  const items = new Map<string, string>();
  const commands: string[][] = [];
  const security: Security = async (args, input) => {
    commands.push(args);
    if (exitCode) return { exitCode, output: "" };
    if (args[0] === "-i") {
      const [, name = "", value = ""] =
        /-s (\S+) -w (\S+)/.exec(input ?? "") ?? [];
      if (keeps) items.set(name, value);
      return { exitCode: 0, output: "" };
    }
    const name = args[2] ?? "";
    const value = items.get(name);
    if (value === undefined) return { exitCode: 44, output: "" };
    if (args[0] === "delete-generic-password") items.delete(name);
    return { exitCode: 0, output: `${value}\n` };
  };
  return { keychain: new Keychain(security), items, commands };
}

const credential = { email: "robin@halcyon.example", token: 'a "b" \\ ö' };

test("a credential is read back as it was saved, and is gone once removed", async () => {
  const { keychain } = fake();
  expect(await keychain.read("jira")).toBeUndefined();
  await keychain.write("jira", credential);
  expect(await keychain.read("jira")).toEqual(credential);
  await keychain.remove("jira");
  await keychain.remove("jira");
  expect(await keychain.read("jira")).toBeUndefined();
});

test("a value never shows in a command's arguments", async () => {
  const { keychain, items, commands } = fake();
  await keychain.write("monday", { token: "secret" });
  const [stored = "?"] = [...items.values()];
  expect(commands.flat().join(" ")).not.toContain(stored);
});

test("a value the Keychain would cut, or did not keep, is refused", async () => {
  const long = { token: "x".repeat(4000) };
  expect(fake().keychain.write("monday", long)).rejects.toThrow("too long");
  const forgetful = fake({ keeps: false }).keychain;
  expect(forgetful.write("monday", { token: "a" })).rejects.toThrow("not keep");
});

test("a locked Keychain is a fault, not a missing credential", () => {
  const { keychain } = fake({ exitCode: 36 });
  expect(keychain.read("jira")).rejects.toThrow("could not be read");
  expect(keychain.remove("jira")).rejects.toThrow("not delete");
});

test("an item Atlas did not write is refused without quoting it", async () => {
  const { keychain, items } = fake();
  items.set(Keychain.item("jira"), "private words");
  const error = await keychain.read("jira").catch((e: Error) => e);
  expect(String(error)).not.toContain("private");
  expect(() => Keychain.item("a b")).toThrow("lower-case");
});

test("the command's input, output and exit code are passed through", async () => {
  expect(await Keychain.run([], "a line\n", "/bin/cat")).toEqual({
    exitCode: 0,
    output: "a line\n",
  });
  const missing = await Keychain.run(["/no/such/file"], "", "/bin/cat");
  expect(missing.exitCode).toBe(1);
});
