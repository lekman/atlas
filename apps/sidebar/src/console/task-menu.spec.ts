import { describe, expect, it } from "bun:test";
import type { Range } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

import { PENDING_NOTE } from "../moves";
import { TaskMenu, type TaskMenuActions } from "./task-menu";

const task = (more: Partial<WorkItem> = {}): WorkItem => ({
  ref: "db:1",
  title: "Move the depot alerts",
  customer: "kestrel",
  band: "today",
  ...more,
});

/** Menu actions that record what each item did. */
const recorder = (open = false) => {
  const did: string[] = [];
  const actions: TaskMenuActions = {
    range: "today",
    open: () => open,
    copy: (t) => did.push(`copy ${t.ref}`),
    done: (t) => did.push(`done ${t.ref}`),
    move: (t, to: Range) => did.push(`move ${t.ref} ${to}`),
    status: (t) => did.push(`status ${t.ref}`),
    execute: (t) => did.push(`execute ${t.ref}`),
  };
  return { did, actions };
};

describe("TaskMenu", () => {
  it("offers copy, done, the other ranges, status and execute for a database task", () => {
    const { did, actions } = recorder();
    const items = TaskMenu.items(task(), actions);
    expect(items.map((i) => i.label)).toEqual([
      "Copy reference",
      "Done",
      "Move to Tomorrow",
      "Move to Backlog",
      "Status",
      "Execute",
    ]);
    for (const item of items) item.onSelect?.();
    expect(did).toEqual([
      "copy db:1",
      "done db:1",
      "move db:1 tomorrow",
      "move db:1 backlog",
      "status db:1",
      "execute db:1",
    ]);
  });

  it("offers no moves for a task outside the database, and nothing for a done one", () => {
    const { actions } = recorder();
    const labels = TaskMenu.items(task({ ref: "Dashboard.md#4" }), actions).map(
      (i) => i.label,
    );
    expect(labels).toEqual(["Copy reference", "Done", "Status", "Execute"]);
    expect(TaskMenu.items(task({ done: true }), actions)).toEqual([]);
    expect(TaskMenu.items(task({ ref: undefined }), actions)).toEqual([]);
  });

  it("holds Status and Execute back while Commander works on the task", () => {
    const { actions } = recorder(true);
    const items = TaskMenu.items(task(), actions);
    const status = items.find((i) => i.label === "Status");
    expect(status).toMatchObject({ disabled: true, hint: PENDING_NOTE });
    expect(
      items.find((i) => i.label === "Copy reference")?.disabled,
    ).toBeUndefined();
  });

  it("notes a pending request first, then a relay that is not live", () => {
    expect(TaskMenu.footer(true, true)).toBe(`${PENDING_NOTE}.`);
    expect(TaskMenu.footer(false, true)).toBeUndefined();
    expect(TaskMenu.footer(false, false)).toBe(
      "The relay is not live, so changes wait for the Mac mini.",
    );
  });

  it("shows a task in the range of its band, and names ranges in words", () => {
    expect(TaskMenu.rangeOf("today")).toBe("today");
    expect(TaskMenu.rangeOf("tomorrow")).toBe("tomorrow");
    expect(TaskMenu.rangeOf("future")).toBe("backlog");
    expect(TaskMenu.rangeOf(undefined)).toBe("backlog");
    expect(TaskMenu.rangeWord("backlog")).toBe("Backlog");
    expect(TaskMenu.fromDatabase(task())).toBe(true);
    expect(TaskMenu.fromDatabase(task({ ref: undefined }))).toBe(false);
  });
});
