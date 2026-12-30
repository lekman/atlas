import { describe, expect, test } from "bun:test";
import { FakeTasks } from "../tests/commander-fakes";
import { BlockedTasks } from "./blocked-tasks";

const TASKS: Record<string, unknown> = {
  "t-1": {
    title: "Pick the helpdesk",
    summary: "  Halcyon Labs   needs one ",
    blockedOn: {
      waitingFor: "Tobias: which support system?",
      reason: "no budget",
      since: "2026-12-09",
    },
  },
  "t-2": {
    blockedOn: {
      waitingFor: "Kestrel Freight's ops lead",
      since: "2026-12-09",
    },
  },
  "t-3": {
    title: "Answered",
    blockedOn: { waitingFor: "Tobias to pick", since: "2026-12-09" },
  },
};

const database = () =>
  new FakeTasks(undefined, (tool, args) =>
    tool === "task_search"
      ? {
          items: [
            { id: "t-1" },
            { id: "t-2" },
            { id: "t-3", title: "From the search" },
          ],
        }
      : TASKS[args.id as string],
  );

describe("BlockedTasks", () => {
  test("lists the blocked tasks that wait on Tobias and that he has not answered since", async () => {
    const tasks = database();
    const items: Record<string, unknown>[] = [];
    const settings = (await tasks.configuration()) ?? { url: "", clients: {} };
    await new BlockedTasks(tasks).list(
      settings,
      "halcyon-labs",
      "halcyon",
      new Map([["db:t-3", "2026-12-10"]]),
      items,
    );
    expect(tasks.calls[0]).toEqual({
      tool: "task_search",
      args: { clientId: "halcyon-labs", blocked: true, limit: 200 },
    });
    expect(items).toEqual([
      {
        kind: "task",
        ref: "db:t-1",
        customer: "halcyon",
        title: "Pick the helpdesk",
        ask: "Tobias: which support system?",
        reason: "no budget",
        detail: "Halcyon Labs needs one",
        since: "2026-12-09",
      },
    ]);
  });

  test("lists a task again when it was blocked after its last answer", async () => {
    const tasks = database();
    const items: Record<string, unknown>[] = [];
    const settings = (await tasks.configuration()) ?? { url: "", clients: {} };
    await new BlockedTasks(tasks).list(
      settings,
      "c",
      "other",
      new Map([["db:t-3", "2026-12-08"]]),
      items,
    );
    expect(items.map((item) => [item.ref, item.title])).toEqual([
      ["db:t-1", "Pick the helpdesk"],
      ["db:t-3", "Answered"],
    ]);
  });

  test("reads the search as Python did", () => {
    expect(BlockedTasks.rows(null)).toEqual([]);
    expect(BlockedTasks.rows({ total: 0 })).toEqual([]);
    expect(() => BlockedTasks.rows({ items: null })).toThrow(
      "'NoneType' object is not iterable",
    );
    expect(() => BlockedTasks.rows("text")).toThrow(
      "'str' object has no attribute 'get'",
    );
    expect(() => BlockedTasks.ref(7)).toThrow(
      'can only concatenate str (not "int") to str',
    );
  });

  test("marks a task that waits on Tobias to act, and lists a new ask after an old answer", async () => {
    const tasks = database();
    const items: Record<string, unknown>[] = [];
    const settings = (await tasks.configuration()) ?? { url: "", clients: {} };
    await new BlockedTasks(tasks).list(
      settings,
      "c",
      "other",
      new Map([["db:t-1\nTobias: which helpdesk?", "2026-12-10"]]),
      items,
    );
    expect(items.map((item) => [item.ref, item.act ?? false])).toEqual([
      ["db:t-1", false],
      ["db:t-3", true],
    ]);
  });
});
