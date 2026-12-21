import { expect, test } from "bun:test";

import type { WorkItem } from "../../sidebar/worklist/model";
import { SavedViews } from "./saved-views";

const TODAY = "2026-03-12";
const TOMORROW = "2026-03-13";
const task = (ref: string, more: Partial<WorkItem> = {}): WorkItem => ({
  ref,
  title: ref,
  customer: "kestrel",
  band: "today",
  day: TODAY,
  ...more,
});
const items = [
  task("db:1"),
  task("db:2", { band: "unscheduled", day: undefined }),
  task("db:3", { meeting: { start: "9:00", end: "9:30" } }),
];
const sources = {
  items,
  range: "today" as const,
  today: TODAY,
  tomorrow: TOMORROW,
  order: [
    { id: "2", position: 2, why: "b" },
    { id: "9", position: 3, why: "gone" },
    { id: "1", position: 1, why: "a" },
  ],
  waiting: [task("db:2", { title: "the ask" }), task("db:7")],
};

test("today's order keeps the brief's order, and leaves out a task the worklist lost", () => {
  expect(SavedViews.tasks("order", sources).map((t) => t.ref)).toEqual([
    "db:1",
    "db:2",
  ]);
});

test("waiting on me takes the worklist's own item for an ask when it has one", () => {
  const asks = SavedViews.tasks("waiting", sources);
  expect(asks.map((t) => t.ref)).toEqual(["db:2", "db:7"]);
  expect(asks[0]?.title).toBe("db:2");
});

test("all open is the range, meetings left out", () => {
  expect(SavedViews.tasks("open", sources).map((t) => t.ref)).toEqual(["db:1"]);
});

test("a task's place in the order, and the line under it", () => {
  const place = SavedViews.place(sources.order, task("db:2"));
  expect(place?.position).toBe(2);
  expect(SavedViews.place(sources.order, task("monday:2"))).toBeUndefined();
  expect(
    SavedViews.note({ id: "1", position: 1, why: "Due", standing: "Done" }),
  ).toBe("1. · Done · Due");
});

test("each view says what it holds when empty", () => {
  expect(SavedViews.empty("order", null)).toContain("has not run");
  expect(SavedViews.empty("order", [])).toContain("Nothing is planned");
  expect(SavedViews.empty("waiting", [])).toBe("Nothing waits on you.");
  expect(SavedViews.empty("open", [])).toBe("");
});
