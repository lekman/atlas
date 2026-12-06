import { describe, expect, it } from "bun:test";

import type { AgentRecord } from "./agent-state";
import type { HerdrTerminal } from "./herdr-terminal";
import {
  agentNote,
  agentWord,
  herdrDoneAsks,
  herdrLive,
  herdrWaitLine,
  herdrWaits,
} from "./herdr-waits";

const agent = (over: Partial<AgentRecord> = {}): AgentRecord => ({
  id: "ops-desk",
  name: "Ops Desk",
  clientId: "kestrel-co",
  customer: "kestrel",
  host: "Mac mini",
  status: "idle",
  note: "",
  ...over,
});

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

const holding = terminal({
  status: "done",
  lastSaid: { at: "", text: "Moved.\n\n**To do**\n1. Approve the queue." },
});

describe("whether a terminal waits on the reader", () => {
  it("waits when blocked, or done with a message that hands over work", () => {
    expect(herdrWaits(terminal({ status: "blocked" }))).toBe(true);
    expect(herdrWaits(holding)).toBe(true);
    expect(herdrDoneAsks(holding)?.items).toEqual(["Approve the queue."]);
    expect(herdrWaits(terminal({ status: "done" }))).toBe(false);
    expect(herdrDoneAsks(terminal({ status: "working" }))).toBeNull();
  });

  it("says why on one line", () => {
    expect(herdrWaitLine(holding)).toBe("Holding · To do: Approve the queue.");
    expect(
      herdrWaitLine(
        terminal({
          status: "blocked",
          blocked: { kind: "question", message: null, question: "Which?" },
        }),
      ),
    ).toBe("Question: Which?");
    expect(herdrWaitLine(terminal({ status: "blocked" }))).toBe("Waiting");
    expect(herdrWaitLine(terminal())).toBeNull();
  });

  it("lists live terminals, waiting first, then working, then by address", () => {
    const live = herdrLive(
      agent({
        herdr: [
          terminal({ address: "a/t3" }),
          terminal({ address: "a/t2", status: "working" }),
          terminal({ address: "a/t1", state: "exited" }),
          terminal({ address: "a/t4", status: "blocked" }),
        ],
      }),
    );
    expect(live.map((t) => t.address)).toEqual(["a/t4", "a/t2", "a/t3"]);
  });
});

describe("an agent's word and note", () => {
  it("follows the terminal that matters most", () => {
    const blocked = terminal({
      status: "blocked",
      blocked: { kind: "permission", message: null },
    });
    expect(agentWord(agent({ herdr: [blocked] }))).toEqual({
      word: "Permission",
      tone: "blocked",
    });
    expect(agentWord(agent({ herdr: [holding] })).word).toBe("Holding");
    expect(
      agentWord(agent({ herdr: [terminal({ status: "working" })] })),
    ).toEqual({ word: "Working", tone: "moving" });
  });

  it("keeps Atlas's words without a terminal, and drops its session line with one", () => {
    expect(agentNote(agent({ note: "Session offline" }))).toBe(
      "Session offline",
    );
    expect(
      agentNote(agent({ note: "Session idle", herdr: [terminal()] })),
    ).toBe("");
    expect(agentNote(agent({ note: "x", herdr: [holding] }))).toBe(
      "To do 1. Approve the queue.",
    );
  });
});
