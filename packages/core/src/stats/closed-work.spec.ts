import { describe, expect, it } from "bun:test";

import { ClosedWork } from "./closed-work";

const task = (title: string, question = false, client = "halcyon") => ({
  title,
  client,
  day: "2026-12-22",
  question,
});

describe("ClosedWork", () => {
  it("knows an answered question by its summary, and nothing else as one", () => {
    expect(
      ClosedWork.isQuestion(
        "A to-do for the operator, raised by Builder at the end of a reply. In full: say which.",
      ),
    ).toBe(true);
    expect(ClosedWork.isQuestion("A to-do list for the release")).toBe(false);
    expect(
      ClosedWork.isQuestion(
        "A to-do for Halcyon, Labs team, raised by Builder.",
      ),
    ).toBe(true);
    expect(ClosedWork.isQuestion(null)).toBe(false);
  });

  it("splits work from questions, and counts the same task once", () => {
    const tasks = [
      task("Ship the export"),
      task("ship  the Export "),
      task("Say which queue first", true),
      task("Say which queue first", true),
      task("Ship the export", false, "kestrel"),
    ];
    const { work, questions } = ClosedWork.split(tasks, (t) => t);
    expect(work.map((t) => `${t.client}:${t.title}`)).toEqual([
      "halcyon:Ship the export",
      "kestrel:Ship the export",
    ]);
    expect(questions).toHaveLength(1);
  });

  it("keeps a work task and a question of the same name apart", () => {
    const { work, questions } = ClosedWork.split(
      [task("Say which queue first", true), task("Say which queue first")],
      (t) => t,
    );
    expect(work).toHaveLength(1);
    expect(questions).toHaveLength(1);
  });

  it("keeps the same title on two days apart", () => {
    const { work } = ClosedWork.split(
      [
        task("Ship the export"),
        { ...task("Ship the export"), day: "2026-12-21" },
      ],
      (t) => t,
    );
    expect(work).toHaveLength(2);
  });

  it("keeps the SQL pattern in step with the expression", () => {
    const like = new RegExp(
      `^${ClosedWork.QUESTION_LIKE.replace(/%/g, ".*")}$`,
    );
    expect(like.test("A to-do for the operator, raised by Builder.")).toBe(
      true,
    );
    expect(ClosedWork.RULES_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
