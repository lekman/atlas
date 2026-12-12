import { describe, expect, test } from "bun:test";
import type { Clock, Hc, HcRun } from "../../core/types";
import { HerdrError } from "../errors";
import { HerdrTerminals } from "../terminals";
import { COMMANDS_SCRIPT } from "./commands-script";
import { HerdrCommands } from "./herdr-commands";

const NOW = new Date("2026-12-11T21:03:04.123Z");
const clock: Clock = {
  now: () => NOW,
  sleep: async () => {
    // No wait in a spec.
  },
  monotonic: () => 0,
};

/** An `hc` that answers `hc get` with a Claude process and `hc exec` with `printed`. */
const fakeHc = (printed: string, ran: string[][]): Hc => ({
  text: async (args) => {
    ran.push([...args]);
    return JSON.stringify({
      foreground: { pid: 77, argv: ["/usr/local/bin/claude"] },
    });
  },
  bytes: async (args) => {
    ran.push([...args]);
    return new TextEncoder().encode(printed);
  },
  withInput: async (): Promise<HcRun> => ({
    exitCode: 1,
    stdout: new Uint8Array(),
  }),
  installed: () => true,
  follow: async () => {
    // Nothing to follow.
  },
});

const commandsOn = (printed: string, ran: string[][], local = "macbook") => {
  const terminals = new HerdrTerminals(fakeHc(printed, ran));
  terminals.rememberLocal(local);
  return new HerdrCommands(terminals, clock);
};

describe("HerdrCommands", () => {
  test("runs the script on the terminal's machine with the session's process", async () => {
    const ran: string[][] = [];
    const got = await commandsOn("user\tdeploy\t\tDeploy it\n", ran).list({
      address: " server/t8 ",
    });
    expect(ran[0]).toEqual(["get", "server/t8", "--json"]);
    expect(ran[1]).toEqual([
      "exec",
      "--on",
      "server",
      "--timeout",
      "20",
      "/bin/sh",
      "-c",
      COMMANDS_SCRIPT,
      "sh",
      "77",
    ]);
    expect(got.address).toBe("server/t8");
    expect(got.commands.find((c) => c.name === "/deploy")?.source).toBe("user");
    expect(got.fetchedAt).toBe("2026-12-11T21:03:04.123000+00:00");
  });

  test("a terminal on this computer runs here and answers with this computer's name", async () => {
    const ran: string[][] = [];
    const got = await commandsOn("", ran).list({ address: "macbook/t3" });
    expect(ran[0]).toEqual(["get", "t3", "--json"]);
    expect(ran[1]?.slice(0, 3)).toEqual(["exec", "--timeout", "20"]);
    expect(got.address).toBe("macbook/t3");
    expect(got.commands.map((c) => c.name)).toContain("/clear");
  });

  test("refuses an address that is not one", async () => {
    const ran: string[][] = [];
    for (const address of [undefined, "", "a b", "../t3"])
      await expect(commandsOn("", ran).list({ address })).rejects.toThrow(
        new HerdrError(
          "address must be a Herdr terminal address, such as t3 or server/t8",
        ),
      );
    expect(ran).toEqual([]);
  });
});
