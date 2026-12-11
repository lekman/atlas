import { beforeEach, describe, expect, test } from "bun:test";
import { PythonText } from "../../core/python-text";
import type { Clock, Hc } from "../../core/types";
import { HerdrError } from "../errors";
import { HerdrTerminals } from "../terminals";
import { HerdrScreen } from "./herdr-screen";
import { SCREEN_TEXT_MAX } from "./types";

const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04Z"),
  sleep: async () => undefined,
  monotonic: () => 0,
};

// Ported from test_herdr.py Screen: herdr_screen is `hc read --json` for one terminal, with its history lines.
describe("Screen", () => {
  let ran: [string[], number][] = [];
  let answer = "";

  const screen = () => {
    const hc: Hc = {
      text: async (args, timeout) => {
        ran.push([[...args], timeout]);
        return answer;
      },
      bytes: async () => new Uint8Array(),
      withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
      installed: () => true,
      follow: async () => undefined,
    };
    const terminals = new HerdrTerminals(hc);
    terminals.rememberLocal("macbook");
    return new HerdrScreen(terminals, clock);
  };

  beforeEach(() => {
    ran = [];
    answer = JSON.stringify({
      complete: true,
      how: "screen",
      text: "> ls\n  depot\n> ",
    });
  });

  test("reads a remote screen", async () => {
    const got = await screen().read({ address: "server/t8" });
    expect(ran).toEqual([[["read", "server/t8", "--json"], 10]]);
    expect(got.address).toBe("server/t8");
    expect(got.machine).toBe("server");
    expect(got.terminal).toBe("t8");
    expect(got.text).toBe("> ls\n  depot\n> ");
    expect(got.complete).toBe(true);
    expect(got.lines).toBe(0);
  });

  test("a local address loses this computer's name for hc and keeps it in the answer", async () => {
    const got = await screen().read({ address: "macbook/t3" });
    expect(ran[0]?.[0]).toEqual(["read", "t3", "--json"]);
    expect(got.address).toBe("macbook/t3");
  });

  test("history lines are passed and capped", async () => {
    const reader = screen();
    await reader.read({ address: "t3", lines: 200 });
    await reader.read({ address: "t3", lines: 5000 });
    await reader.read({ address: "t3", lines: -4 });
    await reader.read({ address: "t3", lines: true });
    expect(ran.map((r) => r[0])).toEqual([
      ["read", "t3", "--lines", "200", "--json"],
      ["read", "t3", "--lines", "1000", "--json"],
      ["read", "t3", "--json"],
      ["read", "t3", "--json"],
    ]);
  });

  test("a bad address runs nothing", async () => {
    for (const address of ["", "t3; rm -rf /", "-x", "a/b/c", null])
      await expect(screen().read({ address })).rejects.toThrow(HerdrError);
    expect(ran).toEqual([]);
  });

  test("an answer without text is an error", async () => {
    answer = JSON.stringify({ complete: true });
    await expect(screen().read({ address: "t3" })).rejects.toThrow(HerdrError);
    answer = "not json";
    await expect(screen().read({ address: "t3" })).rejects.toThrow(HerdrError);
  });

  test("a long screen keeps its end", async () => {
    answer = JSON.stringify({ text: `${"x".repeat(SCREEN_TEXT_MAX + 10)}end` });
    const text = String((await screen().read({ address: "t3" })).text);
    expect(PythonText.length(text)).toBe(SCREEN_TEXT_MAX);
    expect(text.endsWith("end")).toBe(true);
  });

  // Not in the Python tests: the whole answer, and the defaults for `complete` and `how`.
  test("the whole answer, with complete unless hc says false and how as screen by default", async () => {
    answer = JSON.stringify({ text: "x", complete: 0, how: "" });
    expect(await screen().read({ address: "t3", lines: 2 })).toEqual({
      address: "macbook/t3",
      machine: "macbook",
      terminal: "t3",
      text: "x",
      complete: true,
      how: "screen",
      lines: 2,
      fetchedAt: "2026-12-11T21:03:04+00:00",
    });
    answer = JSON.stringify({ text: "x", complete: false, how: "history" });
    const got = await screen().read({ address: "t3" });
    expect([got.complete, got.how]).toEqual([false, "history"]);
    await expect(screen().read({ address: "t3" })).resolves.toBeDefined();
    answer = JSON.stringify({ text: "x" });
    expect((await screen().read({ address: "t3", lines: 1.5 })).lines).toBe(0);
  });

  test("the error names the address hc read", async () => {
    answer = "[]";
    await expect(screen().read({ address: "macbook/t3" })).rejects.toThrow(
      new HerdrError("hc read gave no screen for t3"),
    );
  });
});
