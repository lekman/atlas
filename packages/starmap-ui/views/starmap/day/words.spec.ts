import { describe, expect, it } from "bun:test";

import { DayWords } from "./words";

describe("DayWords", () => {
  it("says the load against a usual day, or alone when that is unknown", () => {
    expect(DayWords.load(15, 14)).toBe("15 of 14 ore");
    expect(DayWords.load(3.25, null)).toBe("3.3 ore");
    expect(DayWords.verdict("room")).toBe("Room to spare");
  });

  it("says what became of a task since the brief, from its live state", () => {
    const task = { id: "a", moveTo: null };
    expect(DayWords.since(task, { a: "done" })).toBe("Done");
    expect(DayWords.since(task, { a: "merged" })).toBe("Done");
    expect(DayWords.since(task, { a: "dropped" })).toBe("Dropped");
    expect(DayWords.since(task, { a: "doing" })).toBeNull();
    expect(DayWords.since({ id: "b", moveTo: "2026-10-20" }, {})).toBe(
      "Moves to Tue 20 Oct",
    );
  });

  it("reads each task's state from the open items, and a missing one as closed", () => {
    const states = DayWords.states([{ id: "a", state: "doing" }], ["a", "b"]);
    expect(states).toEqual({ a: "doing", b: "closed" });
    expect(DayWords.since({ id: "b", moveTo: null }, states)).toBe("Closed");
  });

  it("writes a day the same on every system, and leaves text that is not a day", () => {
    expect(DayWords.day("2026-10-20")).toBe("Tue 20 Oct");
    expect(DayWords.day("2027-01-03")).toBe("Sun 3 Jan");
    expect(DayWords.day("someday")).toBe("someday");
  });

  it("adds up XP and ore", () => {
    const task = {
      id: "a",
      title: "A",
      clientId: "c",
      value: 5,
      effortSize: 3,
    };
    expect(DayWords.sum([task, { ...task, value: 2 }])).toEqual({
      xp: 7,
      ore: 6,
    });
    expect(DayWords.sum([])).toEqual({ xp: 0, ore: 0 });
  });

  it("words the promise and the virtue", () => {
    expect(DayWords.kept("No")).toBe("Not kept");
    expect(DayWords.kept("No promise")).toBe("No promise");
    expect(DayWords.virtue("courage")).toBe("Courage");
    expect(DayWords.doneCount(1)).toBe("1 task done");
    expect(DayWords.doneCount(3)).toBe("3 tasks done");
  });
});
