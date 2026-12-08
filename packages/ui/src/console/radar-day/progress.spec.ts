import { describe, expect, test } from "bun:test";

import { RadarProgress } from "./progress";

const brief = {
  load: { verdict: "full" as const, planned: 15, capacity: 14, reason: "" },
  planned: [
    {
      id: "a",
      title: "A",
      clientId: "c",
      value: 8,
      effortSize: 5,
      position: 1,
      moveTo: null,
      why: "",
    },
    {
      id: "b",
      title: "B",
      clientId: "c",
      value: 5,
      effortSize: 3,
      position: 2,
      moveTo: null,
      why: "",
    },
    {
      id: "c",
      title: "C",
      clientId: "c",
      value: 3,
      effortSize: 2,
      position: 3,
      moveTo: null,
      why: "",
    },
    {
      id: "d",
      title: "D",
      clientId: "c",
      value: 5,
      effortSize: 5,
      position: 4,
      moveTo: "2026-03-13",
      why: "",
    },
  ],
};

describe("RadarProgress", () => {
  test("counts each task where it stands now", () => {
    const progress = RadarProgress.of(brief, {
      a: "done",
      b: "doing",
      c: "dropped",
      d: "todo",
    });
    expect(progress).toEqual({
      planned: 4,
      done: 1,
      moved: 1,
      dropped: 1,
      doing: 1,
      open: 0,
      ore: { planned: 15, done: 5 },
      xp: 8,
    });
  });

  test("a task gone from the open items counts as dropped, a merged one as done", () => {
    const standing = (state: string, moveTo: string | null = null) =>
      RadarProgress.standing({ id: "a", moveTo }, { a: state });
    expect(standing("closed")).toBe("dropped");
    expect(standing("merged")).toBe("done");
    expect(standing("done", "2026-03-13")).toBe("done");
    expect(standing("review")).toBe("doing");
    expect(standing("approved")).toBe("doing");
    expect(standing("todo")).toBe("open");
  });

  test("says the progress in words, leaving out empty counts", () => {
    const progress = RadarProgress.of(brief, {
      a: "done",
      b: "doing",
      c: "todo",
      d: "todo",
    });
    expect(RadarProgress.words(progress)).toBe(
      "1 of 4 done · 1 under way · 1 moved · 1 to do",
    );
  });

  test("gives each count's share of the order", () => {
    const progress = RadarProgress.of(brief, {
      a: "done",
      b: "done",
      c: "doing",
      d: "todo",
    });
    expect(RadarProgress.shares(progress)).toEqual({
      done: 50,
      doing: 25,
      moved: 25,
      dropped: 0,
      open: 0,
    });
  });

  test("an empty order has no shares", () => {
    const progress = RadarProgress.of({ ...brief, planned: [] }, {});
    expect(RadarProgress.shares(progress)).toEqual({
      done: 0,
      doing: 0,
      moved: 0,
      dropped: 0,
      open: 0,
    });
  });
});
