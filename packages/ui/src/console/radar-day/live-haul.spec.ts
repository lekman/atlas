import { expect, test } from "bun:test";

import { LiveHauls } from "./live-haul";

const TODAY = "2026-03-12";
const log = [
  {
    ref: "db:1",
    title: "A",
    customer: "k",
    doneOn: TODAY,
    value: "high",
    pullRequests: ["k/a#1", "k/a#2"],
  },
  {
    ref: "db:2",
    title: "B",
    customer: "k",
    doneOn: TODAY,
    value: "veryHigh",
    pullRequests: ["k/a#2"],
  },
  { ref: "db:3", title: "C", customer: "k", doneOn: TODAY, value: null },
  {
    ref: "db:4",
    title: "D",
    customer: "k",
    doneOn: "2026-03-11",
    value: "high",
    pullRequests: ["k/a#9"],
  },
];

test("counts today's finished tasks, their XP and their distinct pull requests", () => {
  const haul = LiveHauls.of(log, TODAY);
  expect(haul.done.map((t) => t.ref)).toEqual(["db:1", "db:2", "db:3"]);
  expect(haul.xp).toBe(7);
  expect(haul.pullRequests).toBe(2);
  expect(LiveHauls.words(haul)).toBe(
    "3 tasks closed · 7 XP · 2 pull requests linked",
  );
});

test("one of each is said in the singular, and an empty day in plain numbers", () => {
  expect(
    LiveHauls.words({
      done: log.slice(0, 1),
      xp: 3,
      pullRequests: 1,
      questions: 0,
    }),
  ).toBe("1 task closed · 3 XP · 1 pull request linked");
  expect(LiveHauls.words(LiveHauls.of([], TODAY))).toBe(
    "0 tasks closed · 0 XP · 0 pull requests linked",
  );
});

test("counts only references, not other values a stored list may hold", () => {
  const odd = {
    ...log[0],
    pullRequests: ["k/a#1", 5, null] as unknown as string[],
  } as (typeof log)[number];
  expect(LiveHauls.of([odd], odd.doneOn ?? "").pullRequests).toBe(1);
});

test("leaves answered questions out of the work and its XP, and counts them in a line of their own", () => {
  const asked = [
    ...log,
    {
      ref: "db:5",
      title: "Say which queue first",
      customer: "k",
      doneOn: TODAY,
      value: "high",
      pullRequests: ["k/a#7"],
      question: true,
    },
  ];
  const haul = LiveHauls.of(asked, TODAY);
  expect(haul.done.map((t) => t.ref)).toEqual(["db:1", "db:2", "db:3"]);
  expect(haul.xp).toBe(7);
  expect(haul.pullRequests).toBe(2);
  expect(haul.questions).toBe(1);
  expect(LiveHauls.answered(haul.questions)).toBe("1 question answered");
  expect(LiveHauls.answered(41)).toBe("41 questions answered");
  expect(LiveHauls.answered(0)).toBeNull();
});

test("counts the same task closed twice once, with its XP once", () => {
  const twice = [...log, { ...log[0], ref: "db:6" }] as typeof log;
  const haul = LiveHauls.of(twice, TODAY);
  expect(haul.done).toHaveLength(3);
  expect(haul.xp).toBe(7);
});
