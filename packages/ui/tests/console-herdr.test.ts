// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/suspicious/noNonNullAssertedOptionalChain: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import {
  agentNote,
  agentState,
  agentWord,
  herdrWaits,
  isOrchestrator,
  HERDR_SYSTEM,
  herdrLive,
  herdrStatusWord,
  herdrWaitLine,
  readHerdr,
  withHerdr,
  type AgentRecord,
  type HerdrTerminal,
} from "../src/console";

const agent = (over: Partial<AgentRecord>): AgentRecord => ({
  id: "a",
  name: "A",
  clientId: "acme-co",
  customer: "acme",
  host: "Mac mini",
  status: "idle",
  note: "",
  ...over,
});

const terminal = (over: Partial<HerdrTerminal>): HerdrTerminal => ({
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
  it("keeps terminals with an address and drops the rest", () => {
    const doc = readHerdr({
      local: "server",
      terminals: [terminal({}), { agent: "claude-code" }, null],
    });
    expect(doc?.terminals.map((t) => t.address)).toEqual(["server/t1"]);
    expect(doc?.machines).toEqual([]);
  });

  it("is null for anything else", () => {
    expect(readHerdr(null)).toBeNull();
    expect(readHerdr({ agents: [] })).toBeNull();
  });
});

describe("withHerdr", () => {
  it("joins a terminal to the agent its space is named after, ignoring case and spacing", () => {
    const [joined] = withHerdr(
      [agent({ id: "ops", name: "Ops Desk" })],
      [terminal({ space: "ops  desk" })],
    );
    expect(joined!.herdr?.map((t) => t.address)).toEqual(["server/t1"]);
  });

  it("keeps every terminal of a space apart by its address", () => {
    const [joined] = withHerdr(
      [agent({ id: "ops", name: "Ops Desk" })],
      [
        terminal({ address: "server/t1" }),
        terminal({ address: "laptop/t4", machine: "laptop" }),
      ],
    );
    expect(joined!.herdr?.map((t) => t.address)).toEqual([
      "server/t1",
      "laptop/t4",
    ]);
  });

  it("picks the agent on the same machine when two share the name", () => {
    const list = withHerdr(
      [
        agent({ id: "mini", name: "Ops Desk", host: "Mac mini" }),
        agent({ id: "book", name: "Ops Desk", host: "MacBook" }),
      ],
      [terminal({ machine: "macbook", address: "macbook/t2" })],
    );
    expect(list.find((a) => a.id === "book")!.herdr).toHaveLength(1);
    expect(list.find((a) => a.id === "mini")!.herdr).toBeUndefined();
  });

  it("picks per terminal, so one space on two machines joins two agents", () => {
    const list = withHerdr(
      [
        agent({ id: "mini", name: "Ops Desk", host: "Mac mini" }),
        agent({ id: "book", name: "Ops Desk", host: "MacBook" }),
      ],
      [
        terminal({ machine: "mac-mini", address: "mac-mini/t1" }),
        terminal({ machine: "macbook", address: "macbook/t2" }),
      ],
    );
    expect(list.find((a) => a.id === "mini")!.herdr?.[0]!.address).toBe(
      "mac-mini/t1",
    );
    expect(list.find((a) => a.id === "book")!.herdr?.[0]!.address).toBe(
      "macbook/t2",
    );
  });

  it("counts an agent offline as the console does, from its note too", () => {
    const list = withHerdr(
      [
        agent({ id: "old", name: "Ops Desk", note: "Session offline" }),
        agent({ id: "new", name: "Ops Desk" }),
      ],
      [terminal({})],
    );
    expect(list.find((a) => a.id === "new")!.herdr).toHaveLength(1);
  });

  it("keeps a Herdr-only row's id when one of its terminals closes", () => {
    const both = withHerdr(
      [],
      [
        terminal({ space: "Scratch", address: "server/t1" }),
        terminal({ space: "Scratch", address: "laptop/t2" }),
      ],
    );
    const one = withHerdr(
      [],
      [terminal({ space: "Scratch", address: "laptop/t2" })],
    );
    expect(one[0]!.id).toBe(both[0]!.id);
  });

  it("else the one that is not offline", () => {
    const list = withHerdr(
      [
        agent({
          id: "old",
          name: "Ops Desk",
          session: { state: "offline", since: "" },
        }),
        agent({ id: "new", name: "Ops Desk" }),
      ],
      [terminal({})],
    );
    expect(list.find((a) => a.id === "new")!.herdr).toHaveLength(1);
  });

  it("adds an agent for a space no Atlas agent is named after", () => {
    const list = withHerdr(
      [agent({ id: "ops", name: "Ops Desk" })],
      [terminal({ space: "Scratch", address: "laptop/t2", machine: "laptop" })],
    );
    expect(list).toHaveLength(2);
    expect(list[1]).toMatchObject({
      id: "herdr:scratch",
      name: "Scratch",
      clientId: null,
      customer: HERDR_SYSTEM,
      host: "laptop",
    });
  });

  it("leaves out plain shells", () => {
    const list = withHerdr([], [terminal({ agent: null, space: "Shell" })]);
    expect(list).toEqual([]);
  });
});

describe("agentState with Herdr", () => {
  it("is waiting when a terminal is blocked, whatever Atlas heard", () => {
    expect(
      agentState(
        agent({
          session: { state: "busy", since: "" },
          herdr: [terminal({ status: "blocked" })],
        }),
      ),
    ).toBe("waiting");
  });

  it("is working, or idle and not offline, from a running terminal", () => {
    expect(
      agentState(agent({ herdr: [terminal({ status: "working" })] })),
    ).toBe("working");
    expect(
      agentState(
        agent({
          session: { state: "offline", since: "" },
          herdr: [terminal({ status: "idle" })],
        }),
      ),
    ).toBe("idle");
  });

  it("ignores a finished terminal", () => {
    expect(
      agentState(
        agent({
          session: { state: "offline", since: "" },
          herdr: [terminal({ state: "finished", status: "working" })],
        }),
      ),
    ).toBe("offline");
  });
});

describe("the words", () => {
  it("names Herdr's status, and Finished for a terminal that stopped", () => {
    expect(herdrStatusWord(terminal({ status: "working" }))).toBe("Working");
    expect(herdrStatusWord(terminal({ status: "blocked" }))).toBe("Blocked");
    expect(herdrStatusWord(terminal({ state: "finished" }))).toBe("Finished");
  });

  it("gives a blocked terminal's reason and question", () => {
    expect(
      herdrWaitLine(
        terminal({
          status: "blocked",
          blocked: {
            kind: "question",
            message: "answer: Which queue first? (Depot · Yard)",
            question: "Which queue first?",
            options: ["Depot", "Yard"],
          },
        }),
      ),
    ).toBe("Question: Which queue first?");
    expect(
      herdrWaitLine(
        terminal({
          status: "blocked",
          blocked: { kind: "permission", message: "trust this folder" },
        }),
      ),
    ).toBe("Permission prompt: trust this folder");
    expect(herdrWaitLine(terminal({ status: "working" }))).toBeNull();
  });

  it("lists the blocked terminal first", () => {
    const live = herdrLive(
      agent({
        herdr: [
          terminal({ address: "a/t1", status: "idle" }),
          terminal({ address: "a/t2", status: "blocked" }),
          terminal({ address: "a/t3", state: "finished" }),
        ],
      }),
    );
    expect(live.map((t) => t.address)).toEqual(["a/t2", "a/t1"]);
  });
});

describe("Herdr's status decides", () => {
  it("ignores Atlas's open questions and session once a terminal runs", () => {
    const algo = agent({
      name: "Orbit",
      note: "Session offline",
      openQuestions: 2,
      session: { state: "offline", since: "" },
      herdr: [terminal({ status: "idle" })],
    });
    expect(agentState(algo)).toBe("idle");
    expect(agentWord(algo)).toEqual({ word: "Idle", tone: "waiting" });
    expect(agentNote(algo)).toBe("");
  });

  it("reads Done for a terminal that finished its turn, and keeps a real note", () => {
    const done = agent({
      note: "Idle 4 h with 2 open tasks",
      herdr: [terminal({ status: "done" })],
    });
    expect(agentWord(done)).toEqual({ word: "Done", tone: "done" });
    expect(agentNote(done)).toBe("Idle 4 h with 2 open tasks");
  });

  it("keeps Atlas's words without a terminal", () => {
    const plain = agent({ note: "Session offline", openQuestions: 1 });
    expect(agentWord(plain).word).toBe("Waiting on you");
    expect(agentNote(plain)).toBe("Session offline");
  });
});

describe("isOrchestrator", () => {
  it("marks the agent named after its group, by key or by the page's name", () => {
    expect(
      isOrchestrator(agent({ name: "Acme", customer: "acme" }), "Acme Co"),
    ).toBe(true);
    expect(
      isOrchestrator(
        agent({ name: "Halcyon Labs", customer: "hl" }),
        "Halcyon Labs",
      ),
    ).toBe(true);
    expect(
      isOrchestrator(agent({ name: "Ops Desk", customer: "acme" }), "Acme Co"),
    ).toBe(false);
  });
});

describe("a holding pattern", () => {
  const holding = terminal({
    status: "done",
    lastSaid: {
      at: "2026-11-29T06:00:00Z",
      text: "Done.\n\n**Do**\n1. Approve #4.",
    },
  });

  it("waits on you, reads Holding, and says what it hands you", () => {
    const a = agent({ herdr: [holding] });
    expect(agentState(a)).toBe("waiting");
    expect(agentWord(a)).toEqual({ word: "Holding", tone: "blocked" });
    expect(herdrWaitLine(holding)).toBe("Holding · To do: Approve #4.");
    expect(herdrWaits(holding)).toBe(true);
  });

  it("is plain Done when the last message asks nothing, and shows its last paragraph", () => {
    const done = agent({
      note: "Session idle",
      herdr: [
        terminal({
          status: "done",
          lastSaid: { at: "", text: "Merged.\n\nAll checks are green." },
        }),
      ],
    });
    expect(agentWord(done).word).toBe("Done");
    expect(agentNote(done)).toBe("All checks are green.");
  });
});
