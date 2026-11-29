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

  it("starts again when an agent moves group or task, or an item comes, goes or moves", () => {
    const moved = (change: (d: typeof sampleDataset) => typeof sampleDataset) =>
      DatasetChanges.sameAgents(
        sampleDataset,
        change(structuredClone(sampleDataset)),
      );
    expect(
      moved((d) => ({
        ...d,
        agents: d.agents.map((a, i) => (i ? a : { ...a, workingOn: [] })),
      })),
    ).toBe(false);
    expect(
      moved((d) => ({
        ...d,
        agents: d.agents.map((a, i) =>
          i ? a : { ...a, groupId: "elsewhere" },
        ),
      })),
    ).toBe(false);
    expect(moved((d) => ({ ...d, items: d.items.slice(1) }))).toBe(false);
    expect(
      moved((d) => ({
        ...d,
        items: d.items.map((it, i) =>
          i ? it : { ...it, workstreamId: undefined },
        ),
      })),
    ).toBe(false);
    expect(
      moved((d) => ({
        ...d,
        agents: d.agents.map((a) => ({ ...a, status: "idle" as const })),
      })),
    ).toBe(true);
  });
});
