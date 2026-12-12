import { describe, expect, test } from "bun:test";
import { TaskItems } from "./task-items";

const TODAY = "2026-12-11"; // a Friday

describe("TaskItems", () => {
  test("shapes a database item for the page", () => {
    const item = TaskItems.item(
      {
        id: "t1",
        title: "Depot feed",
        state: "review",
        priority: "normal",
        scheduledFor: "2026-12-14",
        blocked: true,
        kind: "admin",
        trackerKey: "KES-7",
        trackerUrl: "https://kestrel.example/KES-7",
        claimedBy: "agent-2",
        quadrant: "do",
        pullRequests: ["kestrel/app#4", 5],
        revision: 3,
        effort: "M",
        businessValue: "high",
        due: "2026-12-18",
      },
      "kestrel",
      TODAY,
      100001,
      "Projects/Depot feed.md",
    );
    expect(item).toEqual({
      customer: "kestrel",
      band: "tomorrow",
      day: "2026-12-14",
      title: "Depot feed",
      done: false,
      state: "review",
      priority: "medium",
      flags: ["active", "admin", "blocked"],
      key: "KES-7",
      link: "https://kestrel.example/KES-7",
      meeting: null,
      order: 100001,
      ref: "db:t1",
      details: "Projects/Depot feed.md",
      source: "database",
      claimedBy: "agent-2",
      quadrant: "do",
      pullRequests: ["kestrel/app#4"],
      revision: 3,
      effort: "M",
      value: "high",
      due: "2026-12-18",
    });
  });

  test("puts each item in its band", () => {
    const band = (task: Record<string, unknown>) =>
      TaskItems.item({ id: "x", ...task }, "k", TODAY, 1, null);
    expect(band({ state: "done", doneOn: "2026-12-10" })).toMatchObject({
      band: "today",
      day: "2026-12-10",
      done: true,
    });
    expect(band({ state: "done" })).toMatchObject({
      band: "today",
      day: TODAY,
    });
    expect(band({})).toMatchObject({
      band: "unscheduled",
      day: null,
      title: "(no title)",
      priority: null,
      pullRequests: null,
    });
    expect(band({ scheduledFor: "2026-12-01" }).band).toBe("today");
    expect(band({ scheduledFor: "2026-12-15" }).band).toBe("future");
    expect(band({ state: "merged", trackerUrl: "http://plain" })).toMatchObject(
      { flags: ["merged"], link: null },
    );
  });

  test("fails as Python did on a broken item", () => {
    expect(() => TaskItems.item({}, "k", TODAY, 1, null)).toThrow("'id'");
    expect(() => TaskItems.item({ id: 7 }, "k", TODAY, 1, null)).toThrow(
      'can only concatenate str (not "int") to str',
    );
    expect(() =>
      TaskItems.item({ id: "x", scheduledFor: 5 }, "k", TODAY, 1, null),
    ).toThrow("'<=' not supported");
  });
});
