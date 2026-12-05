import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { AgentLinks } from "./agent-links";
import { agent, terminal } from "./tests/agents";

describe("AgentLinks", () => {
  const agents = [
    agent("ops-desk"),
    agent("session-yard-crew", { name: "Yard crew session" }),
    agent("field", { name: "Field Laptop" }),
  ];

  it("finds a claim's agent by id, by slug, as a docked session, or by name", () => {
    expect(AgentLinks.forClaim(agents, "ops-desk")?.id).toBe("ops-desk");
    expect(AgentLinks.forClaim(agents, "Ops Desk")?.id).toBe("ops-desk");
    expect(AgentLinks.forClaim(agents, "Yard Crew")?.id).toBe(
      "session-yard-crew",
    );
    expect(AgentLinks.forClaim(agents, "  field laptop ")?.id).toBe("field");
  });

  it("finds nothing for no claim, no agents, or a stranger", () => {
    expect(AgentLinks.forClaim(agents, undefined)).toBeNull();
    expect(AgentLinks.forClaim(null, "ops-desk")).toBeNull();
    expect(AgentLinks.forClaim(agents, "night shift")).toBeNull();
  });

  it("finds a ref's task, never a meeting of the same ref", () => {
    const items: WorkItem[] = [
      {
        ref: "db:1",
        title: "Standup",
        customer: "kestrel",
        meeting: { start: "9:00", end: "9:15" },
      },
      { ref: "db:1", title: "Move the depot alerts", customer: "kestrel" },
    ];
    expect(AgentLinks.task(items, "db:1")?.title).toBe("Move the depot alerts");
    expect(AgentLinks.task(items, "db:2")).toBeNull();
  });

  it("finds an ask's agent: by its terminal for Herdr, by the asker otherwise", () => {
    const inHerdr = agent("field", {
      name: "Field Laptop",
      herdr: [terminal("server/t8")],
    });
    const all = [...agents.slice(0, 2), inHerdr];
    const holding = {
      kind: "herdr" as const,
      worker: "Field Laptop",
      herdr: { address: "server/t8", mode: "holding" as const },
    };
    expect(AgentLinks.forAsk(all, holding, null)?.id).toBe("field");
    expect(
      AgentLinks.forAsk(all, { kind: "atlas", worker: "ops-desk" }, "kestrel")
        ?.id,
    ).toBe("ops-desk");
  });

  it("finds no agent for a task's ask, a closed terminal, or before the agents are read", () => {
    const closed = {
      kind: "herdr" as const,
      herdr: { address: "server/t9", mode: "question" as const },
    };
    expect(
      AgentLinks.forAsk(agents, { kind: "task", worker: "ops-desk" }, null),
    ).toBeNull();
    expect(AgentLinks.forAsk(agents, closed, null)).toBeNull();
    expect(
      AgentLinks.forAsk(null, { kind: "atlas", worker: "ops-desk" }, null),
    ).toBeNull();
  });
});
