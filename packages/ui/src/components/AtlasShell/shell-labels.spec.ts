import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";
import { worlds } from "@atlas/worlds";

import { ShellLabels } from "./shell-labels";

const world = worlds.astronomer;

describe("ShellLabels", () => {
  test("a kind reads as the world's term with the real one beside it", () => {
    expect(ShellLabels.kind(world, "agent", "")).toBe("probe · agent");
    expect(ShellLabels.kind(world, "workstream", "outer planet")).toBe(
      "outer planet · workstream",
    );
  });

  test("a kind the world has no term for reads as itself", () => {
    expect(ShellLabels.kind(world, "group", "")).toBe("group");
  });

  test("every action but Details has a toast", () => {
    expect(ShellLabels.toasts.pause).toBe("Paused");
    expect(Object.keys(ShellLabels.toasts)).not.toContain("details");
  });

  test("the map label counts the systems around home and the agents", () => {
    expect(ShellLabels.map(world, sampleDataset)).toBe(
      `Astronomer map: ${sampleDataset.clients.length - 1} star systems around Terra, ${sampleDataset.agents.length} probes.`,
    );
  });
});
