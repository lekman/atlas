import { describe, expect, it } from "bun:test";

import { probe } from "./console/tests/probe";
import { useAssess } from "./useAssess";

describe("useAssess", () => {
  it("has said nothing before an assessment", () => {
    expect(probe(() => useAssess(async () => ({}))).assessNote).toBeNull();
  });

  it("calls nothing for a task without a ref", async () => {
    const calls: string[] = [];
    const { assess } = probe(() =>
      useAssess(async (tool) => {
        calls.push(tool);
        return {};
      }),
    );
    await assess({ title: "Depot alerts", customer: "halcyon" }, {});
    expect(calls).toEqual([]);
  });

  it("calls task_assess with the task's ref and the change", async () => {
    const calls: unknown[] = [];
    const { assess } = probe(() =>
      useAssess(async (tool, args) => {
        calls.push([tool, args]);
        return {};
      }),
    );
    await assess(
      { ref: "tasks/1", title: "Depot alerts", customer: "halcyon" },
      { effort: "S" },
    );
    expect(calls).toEqual([["task_assess", { ref: "tasks/1", effort: "S" }]]);
  });
});
