// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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
    expect(DatasetChanges.sameShape(sampleDataset, sampleDataset)).toBe(true);
    const fewer = { ...sampleDataset, agents: sampleDataset.agents.slice(1) };
    expect(DatasetChanges.sameShape(sampleDataset, fewer)).toBe(false);
  });

  it("starts again when an agent moves group, or a client or workstream changes", () => {
    const same = (change: (d: typeof sampleDataset) => typeof sampleDataset) =>
      DatasetChanges.sameShape(
        sampleDataset,
        change(structuredClone(sampleDataset)),
      );
    const renamed = <T>(list: T[], key: keyof T) =>
      list.map((x, i) => (i ? x : { ...x, [key]: "Renamed" }));
    expect(
      same((d) => ({
        ...d,
        agents: d.agents.map((a, i) =>
          i ? a : { ...a, groupId: "elsewhere" },
        ),
      })),
    ).toBe(false);
    expect(
      same((d) => ({ ...d, workstreams: renamed(d.workstreams, "title") })),
    ).toBe(false);
    expect(same((d) => ({ ...d, clients: renamed(d.clients, "name") }))).toBe(
      false,
    );
    expect(
      same((d) => ({
        ...d,
        agents: d.agents.map((a) => ({ ...a, shipName: `Ship ${a.id}` })),
      })),
    ).toBe(false);
  });

  it("tells a colon in a name from the space between two names", () => {
    const named = (name: string, shipName: string) => ({
      ...sampleDataset,
      agents: sampleDataset.agents.map((a) => ({ ...a, name, shipName })),
    });
    expect(DatasetChanges.sameShape(named("A:", "B"), named("A", ":B"))).toBe(
      false,
    );
  });

  it("keeps the scene when only statuses, tasks or the work agents do change", () => {
    const same = (change: (d: typeof sampleDataset) => typeof sampleDataset) =>
      DatasetChanges.sameShape(
        sampleDataset,
        change(structuredClone(sampleDataset)),
      );
    expect(
      same((d) => ({
        ...d,
        agents: d.agents.map((a, i) => (i ? a : { ...a, workingOn: [] })),
      })),
    ).toBe(true);
    expect(same((d) => ({ ...d, items: d.items.slice(1) }))).toBe(true);
    expect(
      same((d) => ({
        ...d,
        items: d.items.map((it, i) => (i ? it : { ...it, title: "Renamed" })),
      })),
    ).toBe(true);
    expect(
      same((d) => ({
        ...d,
        agents: d.agents.map((a) => ({ ...a, status: "idle" as const })),
      })),
    ).toBe(true);
  });
});
