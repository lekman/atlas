import { describe, expect, test } from "bun:test";

import { sampleTodoCalls } from "./terminal-todos";

/** Each call's statuses, oldest first. */
const statuses = sampleTodoCalls
  .filter((s) => s.role === "tool")
  .map((s) =>
    (
      JSON.parse(s.input ?? "{}") as { todos: Array<{ status: string }> }
    ).todos.map((t) => t.status),
  );

describe("the sample todo lists", () => {
  test("answer every call with a result, right after it", () => {
    sampleTodoCalls.forEach((step, i) => {
      if (step.role !== "tool") return;
      expect(sampleTodoCalls[i + 1]?.toolUseId).toBe(step.toolUseId);
    });
  });

  test("move the list on, from planned to nearly done", () => {
    expect(statuses[0]).toEqual(["in_progress", "pending", "pending"]);
    expect(statuses.at(-1)).toEqual([
      "completed",
      "completed",
      "in_progress",
      "pending",
    ]);
  });

  test("are oldest first", () => {
    const times = sampleTodoCalls.map((s) => Date.parse(s.at));
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });
});
