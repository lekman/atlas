import { describe, expect, it } from "bun:test";
import type { DayView } from "@atlas/starmap-ui";

import type { WorkItem } from "../../sidebar/worklist/model";
import { TodayOrder } from "./today-order";

const TODAY = "2026-03-12";
const task = (ref: string, day = TODAY): WorkItem => ({
  ref,
  title: `Kestrel task ${ref}`,
  customer: "kestrel",
  day,
});
const brief = {
  load: { verdict: "room", planned: 2, capacity: 4, reason: "" },
  planned: [
    { id: "b", position: 1 },
    { id: "a", position: 2 },
  ],
} as unknown as NonNullable<DayView["brief"]>;

describe("TodayOrder", () => {
  const items = [task("db:a"), task("db:c"), task("db:b")];

  it("lists today's tasks in the brief's order, the rest after them", () => {
    const refs = TodayOrder.tasks(items, "today", TODAY, "2026-03-13", brief);
    expect(refs.map((t) => t.ref)).toEqual(["db:b", "db:a", "db:c"]);
  });

  it("keeps the range's order without a brief", () => {
    const refs = TodayOrder.tasks(items, "today", TODAY, "2026-03-13", null);
    expect(refs.map((t) => t.ref)).toEqual(["db:a", "db:c", "db:b"]);
  });
});
