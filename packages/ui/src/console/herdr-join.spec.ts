import { describe, expect, it } from "bun:test";

import type { AgentRecord } from "./agent-state";
import { isOrchestrator, UNASSIGNED, withHerdr } from "./herdr-join";
import type { HerdrTerminal } from "./herdr-terminal";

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
  machine: "mac-mini",
  terminal: "t1",
  agent: "claude-code",
  folder: "depot",
  cwd: "/work/depot",
  state: "live",
  status: "idle",
  where: "Ops Desk / 1",
  space: "ops  desk",
  tab: "1",
  turn: 1,
  ...over,
});

describe("withHerdr", () => {
  it("joins a terminal to the agent of its space's name, ignoring case and spacing", () => {
    const [joined] = withHerdr([agent()], [terminal()]);
    expect(joined?.herdr?.map((t) => t.address)).toEqual(["server/t1"]);
  });

  it("picks the agent on the terminal's machine when two share a name", () => {
    const laptop = agent({ id: "laptop", host: "MacBook" });
    const mini = agent({ id: "mini", host: "Mac mini" });
    const out = withHerdr([laptop, mini], [terminal()]);
    expect(out.find((a) => a.id === "mini")?.herdr).toHaveLength(1);
    expect(out.find((a) => a.id === "laptop")?.herdr).toBeUndefined();
  });

  it("adds an agent for a space no agent is named after, and leaves shells out", () => {
    const out = withHerdr(
      [agent()],
      [
        terminal({ address: "laptop/t2", space: "Scratch", machine: "laptop" }),
        terminal({ address: "laptop/t3", space: "Shell", agent: null }),
      ],
    );
    expect(out).toHaveLength(2);
    expect(out[1]).toMatchObject({
      id: "herdr:scratch",
      name: "Scratch",
      customer: UNASSIGNED,
      host: "laptop",
    });
  });
});

describe("isOrchestrator", () => {
  it("marks the agent named after its group", () => {
    expect(isOrchestrator(agent({ name: "Kestrel" }), "Kestrel Freight")).toBe(
      true,
    );
    expect(
      isOrchestrator(agent({ name: "Kestrel Freight" }), "Kestrel Freight"),
    ).toBe(true);
    expect(isOrchestrator(agent(), "Kestrel Freight")).toBe(false);
  });
});

describe("withHerdr by tab", () => {
  it("joins a terminal to the agent named after its tab when no agent has the space's name", () => {
    const admin = agent({ id: "admin", name: "Admin" });
    const [joined, extra] = withHerdr(
      [admin],
      [
        terminal({ space: "Halcyon Labs", tab: "Admin" }),
        terminal({ address: "t2", space: "Halcyon Labs", tab: "Website" }),
      ],
    );
    expect(joined?.herdr?.map((t) => t.tab)).toEqual(["Admin"]);
    expect(extra?.herdr?.map((t) => t.tab)).toEqual(["Website"]);
  });
});

describe("withHerdr by tab on another machine", () => {
  it("joins a terminal to the agent named after its tab, whatever machine Herdr names", () => {
    const admin = agent({ id: "admin", name: "Admin", host: "Mac mini" });
    const out = withHerdr(
      [admin],
      [terminal({ space: "Halcyon Labs", tab: "Admin", machine: "server" })],
    );
    expect(out).toHaveLength(1);
    expect(out[0]?.herdr).toHaveLength(1);
  });
});

describe("withHerdr for a space no agent is named after", () => {
  const clients = [{ key: "halcyon", name: "Halcyon Labs" }];

  it("puts it under the client its space is named after, by name or by key", () => {
    const out = withHerdr(
      [],
      [
        terminal({ space: "halcyon  labs", tab: "Website" }),
        terminal({ address: "t2", space: "Halcyon", tab: "1" }),
      ],
      clients,
    );
    expect(out.map((a) => a.customer)).toEqual(["halcyon", "halcyon"]);
    expect(out.map((a) => a.name)).toEqual(["Website", "Halcyon"]);
  });

  it("puts it under Unassigned when its space names no client", () => {
    const [extra] = withHerdr([], [terminal({ space: "Scratch" })], clients);
    expect(extra?.customer).toBe(UNASSIGNED);
    expect(UNASSIGNED).toBe("Unassigned");
  });

  it("leaves out a terminal whose program is a shell", () => {
    const out = withHerdr(
      [agent()],
      [terminal({ agent: "zsh", status: null }), terminal({ agent: "sh" })],
    );
    expect(out[0]?.herdr).toBeUndefined();
    expect(out).toHaveLength(1);
  });
});

describe("isOrchestrator with a mark", () => {
  it("follows the console's mark over the name rule", () => {
    expect(
      isOrchestrator(
        { ...agent({ name: "Kestrel" }), orchestrator: false },
        "Kestrel Freight",
      ),
    ).toBe(false);
    expect(
      isOrchestrator(
        { ...agent({ name: "Admin" }), orchestrator: true },
        "Kestrel Freight",
      ),
    ).toBe(true);
  });
});
