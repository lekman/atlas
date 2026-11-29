import { describe, expect, it } from "bun:test";

import {
  agentNote,
  agentState,
  agentWord,
  herdrAsks,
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

describe("herdrAsks", () => {
  it("finds a Do list under a bold heading", () => {
    const text =
      "Merged #12 and deployed.\n\n**Do**\n1. Approve lekman/tools#4.\n2. Restart the app.\n\nNothing else is open.";
    expect(herdrAsks(text)).toEqual({
      kind: "do",
      title: "To do",
      items: ["Approve lekman/tools#4.", "Restart the app."],
    });
  });

  it("reads an inline Do list", () => {
    expect(herdrAsks("Done.\n\nDo: 1. merge it, 2. deploy it")?.items).toEqual([
      "merge it",
      "deploy it",
    ]);
  });

  it("takes a Decide table's rows, not its header", () => {
    const text =
      "**Decide**\n\n| Decide | Options |\n| --- | --- |\n| Which queue first | Depot · Yard |";
    expect(herdrAsks(text)).toEqual({
      kind: "decide",
      title: "Decide",
      items: ["Which queue first: Depot · Yard"],
    });
  });

  it("joins Do and Decide", () => {
    const text =
      "**Do**\n1. Merge it.\n\n**Decide**\n| Decide | Options |\n| --- | --- |\n| Ship now | Yes · No |";
    expect(herdrAsks(text)).toMatchObject({
      kind: "do",
      title: "To do and decide",
      items: ["Merge it.", "Ship now: Yes · No"],
    });
  });

  it("finds a closing question and a sentence that hands you the next step", () => {
    expect(herdrAsks("All green.\n\nShall I merge it?")?.kind).toBe("question");
    expect(
      herdrAsks("Built it.\n\nThe deploy needs your approval before it runs.")
        ?.kind,
    ).toBe("ask");
  });

  it("reads a To do heading, and asks nothing after Nothing for you", () => {
    expect(herdrAsks("Merged.\n\n**To do**\n1. Approve #4.")?.items).toEqual([
      "Approve #4.",
    ]);
    expect(herdrAsks("Shall I go on?\n\nNothing for you.")).toBeNull();
  });

  it("stops a section at a line that is not an item", () => {
    expect(
      herdrAsks("**Do**\nNone.\n\n**Completed**\n- Deployed the release."),
    ).toBeNull();
  });

  it("does not take a denied handover for an ask", () => {
    expect(
      herdrAsks("Done.\n\nThe deployment no longer needs your approval."),
    ).toBeNull();
    expect(
      herdrAsks("Done.\n\nThe deployment needs your approval.")?.kind,
    ).toBe("ask");
  });

  it("asks nothing of a plain report", () => {
    expect(
      herdrAsks("Moved the task to Monday. Do this again next week."),
    ).toBeNull();
    expect(herdrAsks("")).toBeNull();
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
