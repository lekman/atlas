import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { createAgentActivity } from "./agent-activity";

const agentId = sampleDataset.agents[0]?.id ?? "";

describe("agent activity", () => {
  test("a first reading changes what a view shows", () => {
    const activity = createAgentActivity();
    expect(
      activity.set(agentId, { activity: "shell", contextTokens: 10 }),
    ).toBe(true);
  });

  test("a repeated reading changes nothing", () => {
    const activity = createAgentActivity();
    activity.set(agentId, { activity: "shell", contextTokens: 100 });
    expect(
      activity.set(agentId, { activity: "shell", contextTokens: 101 }),
    ).toBe(false);
  });

  test("a fresh reading is laid over the agent and a stale one is dropped", () => {
    let time = new Date("2026-01-01T00:00:00Z");
    const activity = createAgentActivity({ now: () => time, freshFor: 1000 });
    activity.set(agentId, { activity: "shell", contextTokens: 50 });
    const shown = activity
      .overlay(sampleDataset)
      .agents.find((agent) => agent.id === agentId);
    expect(shown?.activity).toBe("shell");
    time = new Date(time.getTime() + 2000);
    expect(activity.overlay(sampleDataset)).toBe(sampleDataset);
    expect(activity.counts(agentId)).toEqual({});
  });

  test("counts tally each activity, and forget clears them", () => {
    const activity = createAgentActivity();
    activity.set(agentId, { activity: "shell", contextTokens: null });
    activity.set(agentId, { activity: "shell", contextTokens: null });
    expect(activity.counts(agentId)).toEqual({ shell: 2 });
    activity.forget(agentId);
    expect(activity.counts(agentId)).toEqual({});
  });
});
