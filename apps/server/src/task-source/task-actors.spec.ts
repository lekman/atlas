import type { Agent } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { describe, expect, test } from "bun:test";

import { TaskActors } from "./task-actors";

const template = sampleDataset.agents[0] as Agent;
const agent = (id: string, name: string): Agent => ({ ...template, id, name });

describe("TaskActors", () => {
  const agents = [
    agent("tracking", "Tracking"),
    agent("policy-writer", "Policy writer"),
    // A docked agent: the session reader names it after the session.
    agent("session-harbour-watch", "Harbour Watch"),
  ];

  test("an author that is an agent's id names it", () => {
    expect(TaskActors.agentOf(agents, "tracking").agentId).toBe("tracking");
  });

  test("a session name in the stored form names the agent with that name", () => {
    expect(TaskActors.agentOf(agents, "harbour-watch").agentId).toBe(
      "session-harbour-watch",
    );
    expect(TaskActors.agentOf(agents, "policy-writer").agentId).toBe(
      "policy-writer",
    );
  });

  test("a second session of an agent names it by prefix", () => {
    expect(TaskActors.agentOf(agents, "tracking-2").agentId).toBe("tracking");
  });

  test("an exact match beats a shorter agent's prefix", () => {
    const both = [...agents, agent("harbour", "Harbour")];
    expect(TaskActors.agentOf(both, "harbour-watch").agentId).toBe(
      "session-harbour-watch",
    );
  });

  test("an author no agent matches names nobody", () => {
    expect(TaskActors.agentOf(agents, "night-shift")).toEqual({
      ambiguous: false,
    });
  });
});
