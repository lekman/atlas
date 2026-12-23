import { describe, expect, test } from "bun:test";
import { DetailsIndex } from "./details-index";
import { TaskReads } from "./task-reads";
import { FakeClock, FakeDatabase, MemoryFiles, TASKS } from "./tests/fakes";

const TODAY = "2026-12-11";

const reads = (database: FakeDatabase) => {
  const files = new MemoryFiles();
  files.texts.set("/vault/Projects/Depot Feed.md", "# Depot feed");
  return new TaskReads(
    database,
    new DetailsIndex(files, new FakeClock(new Date("2026-12-11T09:00:00Z"))),
  );
};

describe("TaskReads", () => {
  test("reads open items and today's done items, after Dashboard.md's order numbers", async () => {
    const database = new FakeDatabase(TASKS, (_tool, args) =>
      args.text
        ? { items: [] }
        : args.states
          ? {
              items: [
                { id: "d1", state: "done", doneOn: TODAY },
                { id: "d2", state: "done", doneOn: "2026-12-10" },
              ],
            }
          : {
              items: [
                { id: "o1", title: "Depot feed", detailsId: "depot-feed" },
              ],
            },
    );
    const [items, status] = await reads(database).items(TODAY);
    expect(items.map((item) => [item.ref, item.order, item.details])).toEqual([
      ["db:o1", 100001, "Projects/Depot Feed.md"],
      ["db:d1", 100002, null],
    ]);
    expect(status).toEqual({ ok: true, clients: ["kestrel"] });
    expect(database.calls).toEqual([
      [
        "task_search",
        { clientId: "kestrel-freight", limit: 200, text: "A to-do for" },
      ],
      [
        "task_search",
        {
          clientId: "kestrel-freight",
          limit: 200,
          text: "A to-do for",
          states: ["done", "dropped"],
          scheduledFrom: "2026-11-27",
          scheduledTo: "2027-01-10",
        },
      ],
      ["task_search", { clientId: "kestrel-freight", limit: 200 }],
      [
        "task_search",
        { clientId: "kestrel-freight", limit: 200, states: ["done"] },
      ],
    ]);
  });

  test("leaves out an agent's to-do for the operator, open or done today", async () => {
    const database = new FakeDatabase(TASKS, (_tool, args) =>
      args.text
        ? { items: [{ id: "q1" }, { id: "q2" }] }
        : args.states
          ? { items: [{ id: "q2", state: "done", doneOn: TODAY }] }
          : { items: [{ id: "o1", title: "Depot feed" }, { id: "q1" }] },
    );
    const [items, , questions] = await reads(database).items(TODAY);
    expect(items.map((item) => item.ref)).toEqual(["db:o1"]);
    expect(questions).toEqual(["db:q1", "db:q2"]);
  });

  test("has nothing without tasks.json", async () => {
    const database = new FakeDatabase(null);
    expect(await reads(database).items(TODAY)).toEqual([
      [],
      { ok: true, clients: [] },
      [],
    ]);
    expect(await reads(database).doneLog(TODAY)).toEqual({
      items: [],
      days: 28,
    });
    expect(await reads(database).customers()).toEqual(new Set());
  });

  test("logs done items within the days asked, newest first", async () => {
    const done = [
      { id: "a", doneOn: "2026-12-05", title: "A" },
      { id: "b", doneOn: "2026-12-10" },
      { id: "c", doneOn: "2026-12-04" },
      {
        id: "d",
        doneOn: "2026-12-10",
        trackerUrl: "https://k/1",
        pullRequests: ["kestrel/depots#4"],
      },
      { id: "e", doneOn: null },
    ];
    const log = await reads(
      new FakeDatabase(TASKS, (_tool, args) => ({
        items: args.text ? [] : done,
      })),
    ).doneLog(TODAY, 7);
    expect(log.since).toBe("2026-12-05");
    expect(log.days).toBe(7);
    expect((log.items as { ref: string }[]).map((item) => item.ref)).toEqual([
      "db:b",
      "db:d",
      "db:a",
    ]);
    expect((log.items as unknown[])[0]).toEqual({
      ref: "db:b",
      title: "(no title)",
      customer: "kestrel",
      doneOn: "2026-12-10",
      key: null,
      link: null,
      effort: null,
      value: null,
      quadrant: null,
      pullRequests: null,
      question: false,
    });
    expect((log.items as { pullRequests: unknown }[])[1]?.pullRequests).toEqual(
      ["kestrel/depots#4"],
    );
    const capped = await reads(
      new FakeDatabase(TASKS, () => ({ items: [] })),
    ).doneLog(TODAY, 500);
    expect(capped.since).toBe("2026-09-11");
    expect(
      (await reads(new FakeDatabase(TASKS, () => null)).doneLog(TODAY, true))
        .since,
    ).toBe(TODAY);
  });

  test("marks the done tasks that are answered questions, found by their summary's words", async () => {
    const done = [
      { id: "q", doneOn: TODAY, title: "Say which queue first" },
      { id: "w", doneOn: TODAY, title: "Ship the export" },
    ];
    const database = new FakeDatabase(TASKS, (_tool, args) => ({
      items: args.text === "A to-do for" ? [done[0]] : done,
    }));
    const log = await reads(database).doneLog(TODAY, 1);
    expect(
      (log.items as { ref: string; question: boolean }[]).map(
        (item) => `${item.ref}:${item.question}`,
      ),
    ).toContain("db:q:true");
    expect(
      (log.items as { ref: string; question: boolean }[]).find(
        (item) => item.ref === "db:w",
      )?.question,
    ).toBe(false);
  });

  test("names the customers the database holds", async () => {
    expect(await reads(new FakeDatabase(TASKS)).customers()).toEqual(
      new Set(["kestrel"]),
    );
  });
});
