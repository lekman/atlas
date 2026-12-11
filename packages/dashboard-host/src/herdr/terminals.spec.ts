import { describe, expect, test } from "bun:test";
import type { Hc } from "../core/types";
import { HerdrError } from "./errors";
import { HerdrTerminals } from "./terminals";

/** A fake `hc` whose text answers come from `answer`, recording each call. */
const fake = (answer: (args: readonly string[]) => string) => {
  const ran: { args: string[]; timeout: number }[] = [];
  const hc: Hc = {
    text: async (args, timeout) => {
      ran.push({ args: [...args], timeout });
      return answer(args);
    },
    bytes: async () => new Uint8Array(),
    withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
    installed: () => true,
    follow: async () => undefined,
  };
  return { ran, terminals: new HerdrTerminals(hc) };
};

// Not in the Python tests: local_machine, claude_pid and hc_json.
describe("HerdrTerminals", () => {
  test("json adds --json and names the command when hc prints no JSON", async () => {
    const { ran, terminals } = fake(() => "nope");
    await expect(terminals.json(["get", "t3"], 10)).rejects.toThrow(
      new HerdrError("hc get didn't print JSON"),
    );
    expect(ran).toEqual([{ args: ["get", "t3", "--json"], timeout: 10 }]);
  });

  test("this computer's name is asked once and kept", async () => {
    const { ran, terminals } = fake(() =>
      JSON.stringify({ core: { name: "macbook" } }),
    );
    expect(await terminals.localMachine()).toBe("macbook");
    expect(await terminals.localMachine()).toBe("macbook");
    expect(ran).toEqual([
      { args: ["server", "status", "--json"], timeout: 10 },
    ]);
  });

  test("no name is kept as none", async () => {
    const { ran, terminals } = fake(() => JSON.stringify({ core: {} }));
    expect(await terminals.localMachine()).toBe("");
    expect(await terminals.localMachine()).toBe("");
    expect(ran.length).toBe(1);
  });

  test("a HerdrError answers no name and is not kept, so the next call asks again", async () => {
    let fail = true;
    const { ran, terminals } = fake(() => {
      if (fail) throw new HerdrError("hc server took longer than 10 seconds");
      return JSON.stringify({ core: { name: "server" } });
    });
    expect(await terminals.localMachine()).toBe("");
    fail = false;
    expect(await terminals.localMachine()).toBe("server");
    expect(ran.length).toBe(2);
  });

  test("another error is not swallowed", async () => {
    const { terminals } = fake(() => {
      throw new TypeError("broken");
    });
    await expect(terminals.localMachine()).rejects.toThrow("broken");
  });

  test("rememberLocal sets or forgets the name", async () => {
    const { ran, terminals } = fake(() =>
      JSON.stringify({ core: { name: "server" } }),
    );
    terminals.rememberLocal("macbook");
    expect(await terminals.localMachine()).toBe("macbook");
    terminals.rememberLocal(undefined);
    expect(await terminals.localMachine()).toBe("server");
    expect(ran.length).toBe(1);
  });

  test("the Claude Code process in a terminal", async () => {
    const { ran, terminals } = fake(() =>
      JSON.stringify({
        foreground: { pid: 4242, argv: ["/usr/local/bin/claude", "--resume"] },
      }),
    );
    expect(await terminals.claudePid("server/t8")).toBe(4242);
    expect(ran).toEqual([
      { args: ["get", "server/t8", "--json"], timeout: 10 },
    ]);
  });

  test("a terminal with no program, or not Claude Code, is an error", async () => {
    let answer: unknown = { foreground: { argv: ["claude"] } };
    const { terminals } = fake(() => JSON.stringify(answer));
    await expect(terminals.claudePid("t3")).rejects.toThrow(
      new HerdrError("t3 has no running program"),
    );
    answer = { foreground: { pid: 7, argv: ["/bin/zsh"] } };
    await expect(terminals.claudePid("t3")).rejects.toThrow(
      new HerdrError("t3 isn't running Claude Code"),
    );
    answer = { foreground: { pid: 7 } };
    await expect(terminals.claudePid("t3")).rejects.toThrow(
      new HerdrError("t3 isn't running Claude Code"),
    );
    answer = null;
    await expect(terminals.claudePid("t3")).rejects.toThrow(
      new HerdrError("t3 has no running program"),
    );
  });
});
