import { describe, expect, test } from "bun:test";
import { TasksError } from "./errors";
import { TaskActions } from "./task-actions";
import { TaskBatches } from "./task-batches";
import { FakeDatabase, TASKS } from "./tests/fakes";

const TODAY = "2026-12-11";
const tasks: Record<string, Record<string, unknown>> = {
  open: { revision: 1, state: "todo", scheduledFor: null },
  claimed: { revision: 2, state: "doing", claimedBy: "agent-2" },
  closed: { revision: 3, state: "dropped" },
  there: { revision: 4, state: "todo", scheduledFor: TODAY },
};
const database = () =>
  new FakeDatabase(TASKS, (tool, args) => {
    if (tool !== "task_get") return { ok: true };
    const task = tasks[args.id as string];
    if (!task) throw new TasksError(`no task ${args.id as string}`);
    return task;
  });
const batches = (fake: FakeDatabase) =>
  new TaskBatches(fake, new TaskActions(fake));

describe("TaskBatches", () => {
  test("grades each item and skips what it cannot grade", async () => {
    const fake = database();
    const result = await batches(fake).gradeMany([
      { ref: "db:claimed", value: "high", effort: "S" },
      { ref: "HAL-1", value: "high", effort: "S" },
      "db:open",
      { ref: "db:open", value: "enormous", effort: "S" },
      { ref: "db:gone", value: "low", effort: "XL" },
    ]);
    expect(result).toEqual({
      graded: ["db:claimed"],
      skipped: [
        { ref: "HAL-1", why: "not a database item" },
        { ref: null, why: "not a database item" },
        { ref: "db:open", why: "value or effort out of range" },
        { ref: "db:gone", why: "no task gone" },
      ],
    });
    expect(fake.calls[1]).toEqual([
      "task_update",
      {
        by: "Dashboard",
        id: "claimed",
        revision: 2,
        businessValue: "high",
        effort: "S",
        force: true,
      },
    ]);
  });

  test("moves each open item, skipping closed ones and ones already there", async () => {
    const fake = database();
    const result = await batches(fake).actMany(
      ["db:open", "db:closed", "db:there", 7, "db:claimed"],
      "today",
      TODAY,
    );
    expect(result).toEqual({
      moved: ["db:open", "db:claimed"],
      skipped: [
        { ref: "db:closed", why: "closed" },
        { ref: "db:there", why: "already there" },
        { ref: 7, why: "not a database item" },
      ],
    });
    expect(
      fake.calls
        .filter(([tool]) => tool === "task_update")
        .map(([, args]) => args),
    ).toEqual([
      { by: "Dashboard", id: "open", revision: 1, scheduledFor: TODAY },
      {
        by: "Dashboard",
        id: "claimed",
        revision: 2,
        scheduledFor: TODAY,
        force: true,
      },
    ]);
  });

  test("refuses a band it does not know, and a missing tasks.json", async () => {
    await expect(
      batches(database()).actMany(["db:open"], "later", TODAY),
    ).rejects.toThrow("move needs to: today, tomorrow or backlog");
    await expect(batches(new FakeDatabase(null)).gradeMany([])).rejects.toThrow(
      "tasks.json isn't set up",
    );
  });
});
