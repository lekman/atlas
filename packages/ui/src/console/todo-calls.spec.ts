import { sampleTodoCalls } from "@atlas/fixtures";
import { describe, expect, it } from "bun:test";

import { TodoCalls } from "./todo-calls";

const calls = sampleTodoCalls.filter((s) => s.role === "tool");

describe("TodoCalls.read", () => {
  it("reads each item's words and state", () => {
    expect(TodoCalls.read(calls[1]?.input)).toEqual([
      { content: "List the depot alert routes", state: "completed" },
      { content: "Move every route to depot-new", state: "in_progress" },
      { content: "Check the new queue", state: "pending" },
    ]);
  });

  it("reads a state it does not know as pending, and drops an item with no words", () => {
    expect(
      TodoCalls.read(
        JSON.stringify({
          todos: [
            { content: "Plan", status: "blocked" },
            { content: "  ", status: "pending" },
            "Not an item",
          ],
        }),
      ),
    ).toEqual([{ content: "Plan", state: "pending" }]);
  });

  it("reads a state that is not a string as pending, without throwing", () => {
    expect(
      TodoCalls.read(
        '{"todos": [{"content": "Plan", "status": {"toString": null}}, {"content": "Check", "status": ["completed"]}]}',
      ),
    ).toEqual([
      { content: "Plan", state: "pending" },
      { content: "Check", state: "pending" },
    ]);
  });

  it("reads an empty list as empty", () => {
    expect(TodoCalls.read('{"todos": []}')).toEqual([]);
  });

  it("is null for an input the host cut short, or one with no list", () => {
    expect(TodoCalls.read('{"todos": [{"content": "Pl\n…\n}]}')).toBeNull();
    expect(TodoCalls.read("{}")).toBeNull();
    expect(TodoCalls.read("null")).toBeNull();
    expect(TodoCalls.read(undefined)).toBeNull();
  });
});

describe("TodoCalls.summary", () => {
  it("says how much is done and what is under way", () => {
    const list = TodoCalls.read(calls[2]?.input) ?? [];
    expect(TodoCalls.summary(list)).toBe("2 of 4 done, 1 in progress");
    expect(TodoCalls.counts(list)).toEqual({
      total: 4,
      completed: 2,
      inProgress: 1,
    });
  });

  it("leaves out in progress when nothing is, and says when the list is empty", () => {
    expect(TodoCalls.summary([{ content: "Plan", state: "completed" }])).toBe(
      "1 of 1 done",
    );
    expect(TodoCalls.summary([])).toBe("Empty");
  });
});
