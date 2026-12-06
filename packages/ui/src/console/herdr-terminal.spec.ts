import { describe, expect, it } from "bun:test";

import {
  herdrReason,
  herdrStatusWord,
  readHerdr,
  type HerdrTerminal,
} from "./herdr-terminal";

const terminal = (over: Partial<HerdrTerminal> = {}): HerdrTerminal => ({
  address: "server/t1",
  machine: "server",
  terminal: "t1",
  agent: "claude-code",
  folder: "depot",
  cwd: "/work/depot",
  state: "live",
  status: "idle",
  where: "Ops Desk / 1",
  space: "Ops Desk",
  tab: "1",
  turn: 1,
  ...over,
});

describe("readHerdr", () => {
  it("keeps the terminals with an address and drops the rest", () => {
    const doc = readHerdr({
      local: "server",
      machines: [{ name: "laptop", state: "connected" }],
      terminals: [terminal(), { status: "idle" }, null, "t2"],
      fetchedAt: "2026-11-29T06:00:00Z",
    });
    expect(doc?.local).toBe("server");
    expect(doc?.machines).toHaveLength(1);
    expect(doc?.terminals.map((t) => t.address)).toEqual(["server/t1"]);
    expect(doc?.fetchedAt).toBe("2026-11-29T06:00:00Z");
  });

  it("answers null for anything that is not the host's answer", () => {
    expect(readHerdr(null)).toBeNull();
    expect(readHerdr("terminals")).toBeNull();
    expect(readHerdr({ terminals: "t1" })).toBeNull();
    expect(readHerdr({ terminals: [] })).toEqual({
      local: null,
      machines: [],
      terminals: [],
    });
  });
});

describe("herdrStatusWord", () => {
  it("names each status, a stopped terminal and one it does not know", () => {
    expect(herdrStatusWord(terminal({ status: "working" }))).toBe("Working");
    expect(herdrStatusWord(terminal({ status: "done" }))).toBe("Done");
    expect(herdrStatusWord(terminal({ state: "exited" }))).toBe("Finished");
    expect(herdrStatusWord(terminal({ status: "paused" }))).toBe("Paused");
    expect(herdrStatusWord(terminal({ status: null }))).toBe("Unknown");
  });
});

describe("herdrReason", () => {
  it("says why a terminal waits", () => {
    expect(herdrReason({ kind: "question", message: null })).toBe("Question");
    expect(herdrReason({ kind: "permission", message: null })).toBe(
      "Permission prompt",
    );
    expect(herdrReason({ kind: "login", message: null })).toBe("Login");
    expect(herdrReason({ kind: null, message: null })).toBe("Waiting");
  });
});
