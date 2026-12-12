import { describe, expect, test } from "bun:test";
import { TaskToolTexts } from "./task-tool-texts";

describe("TaskToolTexts", () => {
  test("words each answer as the Python host did", () => {
    expect(TaskToolTexts.ok()).toBe('{"ok": true}');
    expect(TaskToolTexts.changed({ moved: ["a", "b"], skipped: ["c"] })).toBe(
      '{"changed": 2, "skipped": ["c"]}',
    );
    expect(TaskToolTexts.changed({ graded: [], skipped: [] })).toBe(
      '{"changed": 0, "skipped": []}',
    );
    expect(
      TaskToolTexts.worklist({ items: [1, 2, 3], database: "tasks" }),
    ).toBe('{"items": 3, "database": "tasks"}');
    expect(
      TaskToolTexts.sync({
        events: { ok: true, doc: {} },
        jira: { ok: false, error: "no jira.json" },
      }),
    ).toBe('{"events": true, "jira": "no jira.json"}');
  });
});
