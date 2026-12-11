import { beforeEach, describe, expect, test } from "bun:test";
import type { Clock, Hc } from "../../core/types";
import { HerdrError } from "../errors";
import { HerdrTerminals } from "../terminals";
import { ThreadReader } from "./thread-reader";
import { THREAD_SCRIPT } from "./thread-script";

const SESSION = "0a1b2c3d-0000-4000-8000-000000000001";
const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04.5Z"),
  sleep: async () => undefined,
  monotonic: () => 0,
};
const line = (fields: Record<string, unknown>) => JSON.stringify(fields);

// Ported from test_herdr.py ThreadDetail: herdr_thread reads the steps for the chat only when `detail` is true.
describe("ThreadDetail", () => {
  let texts: { args: string[]; timeout: number }[] = [];
  let runs: { args: string[]; timeout: number }[] = [];
  let out = "";
  let size = 0;

  const reader = () => {
    const hc: Hc = {
      text: async (args, timeout) => {
        texts.push({ args: [...args], timeout });
        return JSON.stringify({
          foreground: { pid: 4242, argv: ["/usr/local/bin/claude"] },
        });
      },
      bytes: async (args, timeout) => {
        runs.push({ args: [...args], timeout });
        return new TextEncoder().encode(out);
      },
      withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
      installed: () => true,
      follow: async () => undefined,
    };
    const terminals = new HerdrTerminals(hc);
    terminals.rememberLocal("macbook");
    return new ThreadReader(terminals, clock);
  };

  beforeEach(() => {
    texts = [];
    runs = [];
    const body = `${line({ type: "user", uuid: "u1", timestamp: "t1", message: { content: "Hello" } })}\n`;
    size = new TextEncoder().encode(body).length;
    out = `${SESSION}\n/x/${SESSION}.jsonl\n${size}\n0\n${body}`;
  });

  test("plain steps by default", async () => {
    const got = await reader().read({ address: "server/t8" });
    expect(got.entries).toEqual([{ role: "user", at: "t1", text: "Hello" }]);
  });

  test("steps with ids when asked", async () => {
    const got = await reader().read({ address: "server/t8", detail: true });
    expect(got.entries).toEqual([
      { id: "u1", role: "user", at: "t1", text: "Hello" },
    ]);
    expect(got.sessionId).toBe(SESSION);
    expect(got.from).toBe(0);
  });

  // Not in the Python tests: the calls, the whole answer, and the arguments' limits.
  test("asks hc get for the process, then runs the script on the terminal's machine", async () => {
    const got = await reader().read({ address: "server/t8" });
    expect(texts).toEqual([
      { args: ["get", "server/t8", "--json"], timeout: 10 },
    ]);
    expect(runs).toEqual([
      {
        args: [
          "exec",
          "--on",
          "server",
          "--timeout",
          "20",
          "/bin/sh",
          "-c",
          THREAD_SCRIPT,
          "sh",
          "4242",
          "0",
          "524288",
        ],
        timeout: 30,
      },
    ]);
    expect(got).toEqual({
      address: "server/t8",
      machine: "server",
      sessionId: SESSION,
      transcript: `${SESSION}.jsonl`,
      size,
      fileSize: size,
      from: 0,
      truncated: false,
      entries: [{ role: "user", at: "t1", text: "Hello" }],
      fetchedAt: "2026-12-11T21:03:04.500000+00:00",
    });
  });

  test("a terminal on this computer runs without --on and answers with this computer's name", async () => {
    const got = await reader().read({
      address: " macbook/t3 ",
      after: 7,
      maxBytes: 10,
    });
    expect(texts[0]?.args).toEqual(["get", "t3", "--json"]);
    expect(runs[0]?.args.slice(0, 2)).toEqual(["exec", "--timeout"]);
    expect(runs[0]?.args.slice(-3)).toEqual(["4242", "7", "4096"]);
    expect(got.address).toBe("macbook/t3");
    expect(got.machine).toBe("macbook");
  });

  test("arguments are kept within their limits, as Python's int checks read them", async () => {
    await reader().read({ address: "t3", after: -5, maxBytes: 9_000_000 });
    await reader().read({ address: "t3", after: 1.5, maxBytes: "x" });
    await reader().read({ address: "t3", after: true });
    expect(runs.map((r) => r.args.slice(-2))).toEqual([
      ["0", "2097152"],
      ["0", "524288"],
      ["True", "524288"],
    ]);
  });

  test("the last `limit` steps, at least one", async () => {
    const body = ["a", "b", "c"]
      .map(
        (text) =>
          `${line({ type: "user", timestamp: text, message: { content: text } })}\n`,
      )
      .join("");
    out = `${SESSION}\n/x/${SESSION}.jsonl\n${body.length}\n0\n${body}`;
    expect(
      (await reader().read({ address: "t3", limit: 2 })).entries.map(
        (e) => e.text,
      ),
    ).toEqual(["b", "c"]);
    expect(
      (await reader().read({ address: "t3", limit: 0 })).entries.map(
        (e) => e.text,
      ),
    ).toEqual(["c"]);
  });

  test("a cut read drops its partial first line and says so", async () => {
    out = `${SESSION}\n/x/${SESSION}.jsonl\n100\n40\n{"half\n${line({ type: "user", timestamp: "t", message: { content: "whole" } })}\n`;
    const got = await reader().read({ address: "t3" });
    expect(got.entries).toEqual([{ role: "user", at: "t", text: "whole" }]);
    expect(got.from).toBe(47);
    expect(got.truncated).toBe(true);
  });

  test("a bad address runs nothing, and output without a transcript is an error", async () => {
    await expect(reader().read({ address: "a/b/c" })).rejects.toThrow(
      new HerdrError(
        "address must be a Herdr terminal address, such as t3 or server/t8",
      ),
    );
    expect(texts).toEqual([]);
    for (const answer of [
      "",
      `${SESSION}\n/x\n19\n0`,
      `not-a-session\n/x\n19\n0\n`,
      `${SESSION}\n/x\n1 9\n0\n`,
    ]) {
      out = answer;
      await expect(reader().read({ address: "t3" })).rejects.toThrow(
        new HerdrError("no Claude transcript found for t3"),
      );
    }
  });
});
