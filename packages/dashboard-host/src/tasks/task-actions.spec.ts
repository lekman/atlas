import { describe, expect, test } from "bun:test";
import { TaskActions } from "./task-actions";
import { FakeDatabase, TASKS } from "./tests/fakes";

const TODAY = "2026-12-11"; // a Friday
const current =
  (extra: Record<string, unknown> = {}) =>
  (tool: string) =>
    tool === "task_get"
      ? { id: "t1", revision: 4, state: "todo", ...extra }
      : { ok: true };

describe("TaskActions", () => {
  test("completes an item at its revision", async () => {
    const database = new FakeDatabase(TASKS, current());
    await new TaskActions(database).act("db:t1", "done", null, TODAY);
    expect(database.calls).toEqual([
      ["task_get", { id: "t1" }],
      ["task_complete", { by: "Dashboard", id: "t1", revision: 4 }],
    ]);
  });

  test("moves an item, with force when an agent has claimed it", async () => {
    const database = new FakeDatabase(
      { ...TASKS, by: "" },
      current({ claimedBy: "agent-2" }),
    );
    const actions = new TaskActions(database);
    await actions.act("db:t1", "move", "tomorrow", TODAY);
    await actions.act("db:t1", "move", "backlog", TODAY);
    expect(database.calls[1]).toEqual([
      "task_update",
      {
        by: "Dashboard",
        id: "t1",
        revision: 4,
        scheduledFor: "2026-12-14",
        force: true,
      },
    ]);
    expect(database.calls[3]?.[1].scheduledFor).toBeNull();
    await expect(
      actions.act("db:t1", "move", "someday", TODAY),
    ).rejects.toThrow("move needs to: today, tomorrow or backlog");
  });

  test("needs tasks.json", async () => {
    await expect(
      new TaskActions(new FakeDatabase(null)).act("db:t1", "done", null, TODAY),
    ).rejects.toThrow("tasks.json isn't set up");
  });

  test("sets a state, through task_complete for done, and not at all when it is already so", async () => {
    const database = new FakeDatabase(
      TASKS,
      current({ claim: { by: "agent" } }),
    );
    const actions = new TaskActions(database);
    await actions.setState("db:t1", "review");
    await actions.setState("db:t1", "done");
    await actions.setState("db:t1", "todo");
    expect(
      database.calls.map(([tool, args]) => [
        tool,
        args.state ?? null,
        args.force ?? null,
      ]),
    ).toEqual([
      ["task_get", null, null],
      ["task_update", "review", true],
      ["task_get", null, null],
      ["task_complete", null, true],
      ["task_get", null, null],
    ]);
    await expect(actions.setState("HAL-1", "done")).rejects.toThrow(
      "only task database items have a state",
    );
    await expect(actions.setState("db:t1", "lost")).rejects.toThrow(
      "state must be one of todo, doing, review, approved, merged, done, dropped",
    );
  });

  test("assesses value, effort and due date, or clears them", async () => {
    const database = new FakeDatabase(TASKS, current());
    const actions = new TaskActions(database);
    await actions.assessOne("db:t1", {
      value: "veryHigh",
      effort: null,
      due: "2026-12-18",
    });
    expect(database.calls[1]).toEqual([
      "task_update",
      {
        by: "Dashboard",
        id: "t1",
        revision: 4,
        businessValue: "veryHigh",
        effort: null,
        due: "2026-12-18",
      },
    ]);
    await actions.assessOne("db:t1", { due: null });
    expect(database.calls[3]?.[1]).toEqual({
      by: "Dashboard",
      id: "t1",
      revision: 4,
      due: null,
    });
  });

  test("refuses an assessment out of range", async () => {
    const actions = new TaskActions(new FakeDatabase(TASKS, current()));
    await expect(actions.assessOne("t1", { value: "high" })).rejects.toThrow(
      "only task database items can be assessed",
    );
    await expect(actions.assessOne("db:t1", { value: "huge" })).rejects.toThrow(
      "value out of range",
    );
    await expect(actions.assessOne("db:t1", { effort: "XXL" })).rejects.toThrow(
      "effort out of range",
    );
    await expect(
      actions.assessOne("db:t1", { due: "2026-12-18T10:00" }),
    ).rejects.toThrow("due must be YYYY-MM-DD or null");
    await expect(actions.assessOne("db:t1", { due: 20261218 })).rejects.toThrow(
      "due must be YYYY-MM-DD or null",
    );
    await expect(actions.assessOne("db:t1", {})).rejects.toThrow(
      "nothing to change",
    );
  });
});
