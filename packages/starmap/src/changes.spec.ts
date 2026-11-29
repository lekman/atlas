import { describe, expect, it } from "bun:test";

import type { AgentStatus } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { DatasetChanges } from "./changes";

describe("DatasetChanges", () => {
  it("turns a changed status into a status-change event, and nothing else", () => {
    const agent = sampleDataset.agents[0]!;
    const to: AgentStatus = agent.status === "idle" ? "running" : "idle";
    const after = {
      ...sampleDataset,
      agents: sampleDataset.agents.map((a) =>
        a.id === agent.id ? { ...a, status: to } : a,
      ),
    };
    expect(DatasetChanges.events(sampleDataset, after)).toEqual([
      { type: "status-change", agentId: agent.id, to, text: agent.note || to },
    ]);
    expect(DatasetChanges.events(sampleDataset, sampleDataset)).toEqual([]);
  });

  it("tells when the agents, clients or workstreams changed", () => {
    expect(DatasetChanges.sameAgents(sampleDataset, sampleDataset)).toBe(true);
    const fewer = { ...sampleDataset, agents: sampleDataset.agents.slice(1) };
    expect(DatasetChanges.sameAgents(sampleDataset, fewer)).toBe(false);
  });
});
