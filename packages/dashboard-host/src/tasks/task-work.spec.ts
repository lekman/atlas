import { describe, expect, test } from "bun:test";
import { DashboardLines } from "./dashboard-lines";
import { DASHBOARD } from "./tests/fakes";
import { TaskToolsFixture } from "./tests/tools";

const taskTools = TaskToolsFixture.make;

const PLAN = DashboardLines.lineRef(DASHBOARD.split("\n")[8] ?? "");
const task = (tool: string) =>
  tool === "task_get" ? { revision: 2, state: "todo" } : { items: [] };

describe("TaskWork", () => {
  test("ticks a Dashboard.md item and answers with the worklist read again", async () => {
    const { tools, files } = taskTools();
    const work = (tools as unknown as { work: import("./task-work").TaskWork })
      .work;
    const result = await work.editTask({ ref: PLAN }, "done");
    expect(result.ok).toBe(true);
    expect(files.texts.get("/vault/Dashboard.md")).toContain(
      "- [x] 🔴🚧 **[HAL-12]",
    );
    expect(
      (
        result.tasks as { items: { title: string; done: boolean }[] }
      ).items.find((item) => item.title === "Cut-over plan")?.done,
    ).toBe(true);
  });

  test("sends a db: ref to the task database", async () => {
    const { tools, database } = taskTools(task);
    const work = (tools as unknown as { work: import("./task-work").TaskWork })
      .work;
    await work.editTask({ ref: "db:k1", to: "backlog" }, "move");
    expect(database.calls.slice(0, 2)).toEqual([
      ["task_get", { id: "k1" }],
      [
        "task_update",
        { by: "Dashboard", id: "k1", revision: 2, scheduledFor: null },
      ],
    ]);
  });

  test("checks its arguments before it queues", async () => {
    const { tools } = taskTools(task);
    const work = (tools as unknown as { work: import("./task-work").TaskWork })
      .work;
    await expect(work.editTask({}, "done")).rejects.toThrow("ref is required");
    await expect(work.gradeMany({ grades: [] })).rejects.toThrow(
      "grades must list 1 to 200 items",
    );
    await expect(
      work.moveMany({ refs: Array(201).fill("db:x"), to: "today" }),
    ).rejects.toThrow("refs must list 1 to 200 items");
    const moved = await work.moveMany({ refs: ["db:k1"], to: "today" });
    expect(Object.keys(moved)).toEqual(["ok", "moved", "skipped", "tasks"]);
  });
});
