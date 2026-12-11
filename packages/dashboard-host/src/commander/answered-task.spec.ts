import { describe, expect, test } from "bun:test";
import { AnsweredTask } from "./answered-task";
import { FakePorts } from "./tests/commander-fakes";

describe("AnsweredTask.clear", () => {
  test("warns when tasks.json is not set up", async () => {
    const fakes = new FakePorts();
    fakes.tasks.settings = null;
    expect(await AnsweredTask.clear(fakes.ports().tasks, "t-1", "d", "x")).toBe(
      "answer sent, but the task stays blocked: tasks.json isn't set up",
    );
  });

  test("reads a stale revision again once, then warns", async () => {
    const fakes = new FakePorts();
    fakes.tasks.answer = (tool) => {
      if (tool === "task_get") return { blocked: true, revision: 1 };
      throw new Error("stale Revision 1");
    };
    expect(await AnsweredTask.clear(fakes.ports().tasks, "t-1", "d", "x")).toBe(
      "answer sent, but the task stays blocked: stale Revision 1",
    );
    expect(fakes.tasks.calls.map((call) => call.tool)).toEqual([
      "task_get",
      "task_update",
      "task_get",
      "task_update",
    ]);
  });

  test("a task with no revision is tried twice, as Python's KeyError names the revision", async () => {
    const fakes = new FakePorts();
    fakes.tasks.answer = () => ({ blocked: true });
    expect(await AnsweredTask.clear(fakes.ports().tasks, "t-1", "d", "x")).toBe(
      "answer sent, but the task stays blocked: 'revision'",
    );
    expect(fakes.tasks.calls).toHaveLength(2);
  });

  test("warns at once on any other failure, and leaves an unblocked task alone", async () => {
    const fakes = new FakePorts();
    fakes.tasks.answer = () => {
      throw new Error("the tasks server answered HTTP 502");
    };
    expect(await AnsweredTask.clear(fakes.ports().tasks, "t-1", "d", "x")).toBe(
      "answer sent, but the task stays blocked: the tasks server answered HTTP 502",
    );
    expect(fakes.tasks.calls).toHaveLength(1);
    fakes.tasks.answer = () => ({ blocked: false });
    expect(
      await AnsweredTask.clear(fakes.ports().tasks, "t-1", "d", "x"),
    ).toBeNull();
  });
});
