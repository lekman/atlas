import { beforeEach, describe, expect, test } from "bun:test";
import type { Clock, Hc } from "../../core/types";
import { HerdrError } from "../errors";
import { HerdrTerminals } from "../terminals";
import type { PromptReader } from "../types";
import { BlockedDetails } from "./blocked-details";
import { HerdrAgents } from "./herdr-agents";
import { ThreadReader } from "./thread-reader";

const SESSION = "0a1b2c3d-0000-4000-8000-000000000001";
const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04.5Z"),
  sleep: async () => undefined,
  monotonic: () => 0,
};
const prompts: PromptReader = {
  permissionDetail: async () => ({}),
  screenQuestion: async () => null,
  waitingQuestions: () => null,
};
const reply = (text: string) =>
  `${JSON.stringify({ type: "assistant", timestamp: "t", message: { content: [{ type: "text", text }] } })}\n`;

// Not a Python test class: `agents()` with a fake `hc`, which the Python tests never ran.
describe("HerdrAgents", () => {
  let listing: unknown;
  let gets: Record<string, unknown> = {};
  let ran: string[][] = [];

  const agents = () => {
    const hc: Hc = {
      text: async (args) => {
        ran.push([...args]);
        if (args[0] === "ls") return JSON.stringify(listing);
        const got = gets[String(args[1])];
        if (got instanceof Error) throw got;
        return JSON.stringify(got);
      },
      bytes: async (args) => {
        const body = reply(`Done in ${args[1] === "--on" ? args[2] : "here"}`);
        return new TextEncoder().encode(
          `${SESSION}\n/x/${SESSION}.jsonl\n${body.length}\n0\n${body}`,
        );
      },
      withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
      installed: () => true,
      follow: async () => undefined,
    };
    const terminals = new HerdrTerminals(hc);
    terminals.rememberLocal("macbook");
    const threads = new ThreadReader(terminals, clock);
    return new HerdrAgents(
      terminals,
      new BlockedDetails(terminals, prompts, threads),
      threads,
      clock,
    );
  };

  beforeEach(() => {
    ran = [];
    gets = {};
    listing = {
      terminals: [
        {
          address: "t3",
          agent: "claude-code",
          status: "blocked",
          where: "Halcyon / 1",
        },
        {
          address: "server/t8",
          agent: "claude-code",
          status: "done",
          where: "Kestrel / 2",
        },
        { address: "t4", status: "done" },
        "not a terminal",
      ],
      machines: [{ name: "server", state: "connected", extra: 1 }, "x"],
      hidden_finished: 2,
    };
  });

  test("lists each terminal, with why a blocked one waits and what a finished one said", async () => {
    gets.t3 = {
      status: { state: "blocked", kind: "trust", msg: "Trust this folder?" },
    };
    gets["server/t8"] = { foreground: { pid: 9, argv: ["claude"] } };
    const got = await agents().list();
    expect(got).toEqual({
      local: "macbook",
      machines: [{ name: "server", state: "connected" }],
      terminals: [
        expect.objectContaining({
          address: "macbook/t3",
          blocked: { kind: "trust", message: "Trust this folder?" },
        }),
        expect.objectContaining({
          address: "server/t8",
          lastSaid: { at: "t", text: "Done in server" },
        }),
        expect.not.objectContaining({ lastSaid: expect.anything() }),
      ],
      hiddenFinished: 2,
      fetchedAt: "2026-12-11T21:03:04.500000+00:00",
    });
    expect(ran[0]).toEqual(["ls", "--json"]);
  });

  test("a terminal Herdr cannot read carries the error, and a transcript that cannot be read says nothing", async () => {
    gets.t3 = new HerdrError("t3 is gone");
    gets["server/t8"] = new HerdrError("server is not connected");
    const got = await agents().list();
    const terminals = got.terminals as Record<string, unknown>[];
    expect(terminals[0]?.blocked).toEqual({
      kind: null,
      message: null,
      error: "t3 is gone",
    });
    expect(terminals[1]?.lastSaid).toBeNull();
  });

  test("another error fails the whole list, as it did in Python", async () => {
    gets.t3 = new TypeError("broken");
    await expect(agents().list()).rejects.toThrow("broken");
  });

  test("an empty listing, and one with no name for this computer", async () => {
    listing = null;
    expect(await agents().list()).toEqual({
      local: "macbook",
      machines: [],
      terminals: [],
      hiddenFinished: null,
      fetchedAt: "2026-12-11T21:03:04.500000+00:00",
    });
    listing = { terminals: 5 };
    await expect(agents().list()).rejects.toThrow(
      "'int' object is not iterable",
    );
  });
});
