// biome-ignore-all lint/correctness/noUnsafeOptionalChaining: baseline in architecture.json
import { describe, expect, test } from "bun:test";
import { DashboardLines } from "./dashboard-lines";
import { TaskToolsFixture } from "./tests/tools";

const taskTools = TaskToolsFixture.make;

const ROUTE = DashboardLines.lineRef("- [ ] 🟡 Route review 📅 10:00 – 10:30");
const text = (answer: { content: { text: string }[] }) =>
  answer.content[0]?.text;

describe("TaskTools", () => {
  test("offers the ten worklist tools", () => {
    expect(Object.keys(taskTools().handlers).sort()).toEqual([
      "details_read",
      "sync_now",
      "task_assess",
      "task_done",
      "task_grade_many",
      "task_log",
      "task_move",
      "task_move_many",
      "task_state",
      "worklist",
    ]);
  });

  test('answers an edit with {"ok": true} and the worklist as structured content', async () => {
    const { handlers } = taskTools();
    const answer = await handlers.task_done?.({ ref: ROUTE });
    expect(answer?.isError).toBe(false);
    expect(text(answer as never)).toBe('{"ok": true}');
    expect(
      (answer?.structuredContent as { tasks: unknown }).tasks,
    ).toBeDefined();
  });

  test("answers a refusal with its words, and logs it", async () => {
    const { handlers, log } = taskTools();
    const answer = await handlers.task_move?.({ ref: ROUTE, to: "today" });
    expect(answer).toEqual({
      content: [{ type: "text", text: "that item is already in today" }],
      isError: true,
    });
    expect(log.lines).toEqual([
      "task_move failed: that item is already in today",
    ]);
  });

  test("counts the changes of a many-item tool", async () => {
    const { handlers } = taskTools((tool) =>
      tool === "task_get" ? { revision: 1, state: "todo" } : { items: [] },
    );
    const answer = await handlers.task_move_many?.({
      refs: ["db:a", "HAL-1"],
      to: "tomorrow",
    });
    expect(text(answer as never)).toBe(
      '{"changed": 1, "skipped": [{"ref": "HAL-1", "why": "not a database item"}]}',
    );
    const graded = await handlers.task_grade_many?.({
      grades: [{ ref: "db:a", value: "low", effort: "XS" }],
    });
    expect(text(graded as never)).toBe('{"changed": 1, "skipped": []}');
  });

  test("passes only the assessment fields given, and sets a state", async () => {
    const { handlers, database } = taskTools((tool) =>
      tool === "task_get" ? { revision: 1, state: "todo" } : { items: [] },
    );
    await handlers.task_assess?.({ ref: "db:a", effort: "L", other: 1 });
    expect(database.calls[1]).toEqual([
      "task_update",
      { by: "Dashboard", id: "a", revision: 1, effort: "L" },
    ]);
    const state = await handlers.task_state?.({ ref: "db:a", state: "doing" });
    expect(text(state as never)).toBe('{"ok": true}');
  });

  test("reads the done log for whole days only, with the time it was read", async () => {
    const { handlers } = taskTools();
    const seven = (await handlers.task_log?.({ days: 7 }))
      ?.structuredContent as Record<string, unknown>;
    expect(seven).toMatchObject({ days: 7, since: "2026-12-05" });
    expect(seven.fetchedAt).toMatch(/^2026-12-11T\d\d:04:05\+00:00$/);
    const fallback = (await handlers.task_log?.({ days: "7" }))
      ?.structuredContent as Record<string, unknown>;
    expect(fallback.days).toBe(28);
  });

  test("answers the worklist with its count and the database's status", async () => {
    const { handlers } = taskTools();
    const answer = await handlers.worklist?.({});
    expect(text(answer as never)).toBe(
      '{"items": 4, "database": {"ok": true, "clients": ["kestrel"]}}',
    );
  });

  test("reads a details page, and refuses a path outside the vault", async () => {
    const { handlers, files } = taskTools();
    files.texts.set("/vault/Projects/Plan.md", "# Plan");
    expect(
      (
        (await handlers.details_read?.({ path: "Projects/Plan.md" }))
          ?.structuredContent as { md: string }
      ).md,
    ).toBe("# Plan");
    expect(
      text((await handlers.details_read?.({ path: "/etc/hosts.md" })) as never),
    ).toBe("no details page at that path");
  });

  test("answers the sync with each part's ok or error", async () => {
    const { handlers } = taskTools();
    const answer = await handlers.sync_now?.({});
    expect(text(answer as never)).toBe(
      '{"tasks": true, "events": "mise not found; install it, or put it in ~/.local/bin", "jira": "no output"}',
    );
  });
});
