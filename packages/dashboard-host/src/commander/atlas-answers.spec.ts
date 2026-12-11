import { describe, expect, test } from "bun:test";
import { AtlasAnswers } from "./atlas-answers";
import { FakePorts } from "./tests/commander-fakes";

describe("AtlasAnswers.request", () => {
  test("withdraws on Dismiss, with the text as a note", () => {
    expect(AtlasAnswers.request(AtlasAnswers.DISMISS, "", {})).toEqual({
      path: "close",
      body: { resolution: "withdrawn" },
    });
    expect(
      AtlasAnswers.request(AtlasAnswers.DISMISS, "done already", {}),
    ).toEqual({
      path: "close",
      body: { resolution: "withdrawn", note: "done already" },
    });
  });

  test("answers each part of a question of several parts", () => {
    expect(
      AtlasAnswers.request("", "thanks", { "Which depot?": "North" }),
    ).toEqual({
      path: "answer",
      body: { answers: { "Which depot?": "North" }, note: "thanks" },
    });
  });

  test("answers with the choice, and the text as a note beside it", () => {
    expect(AtlasAnswers.request("Ship it", "", {})).toEqual({
      path: "answer",
      body: { answer: "Ship it" },
    });
    expect(AtlasAnswers.request("Ship it", "today", {})).toEqual({
      path: "answer",
      body: { answer: "Ship it", note: "today" },
    });
    expect(
      AtlasAnswers.request("", "x".repeat(1500), {}).body.answer,
    ).toHaveLength(1000);
  });
});

describe("AtlasAnswers.answer", () => {
  test("posts the answer and says who gets it", async () => {
    const fakes = new FakePorts();
    const answers = new AtlasAnswers(fakes.atlas, fakes.clock);
    const got = await answers.answer(
      { id: "q-7", worker: " halcyon-labs:scout " },
      "Yes",
      "",
      "dash-x",
      "ask:atlas:q-7",
      {},
    );
    expect(fakes.atlas.sent).toEqual([
      {
        method: "POST",
        path: "/api/questions/q-7/answer",
        body: { answer: "Yes" },
      },
    ]);
    expect(got).toEqual({
      ok: true,
      request: {
        id: "dash-x",
        action: "answer",
        state: "answered",
        ref: "ask:atlas:q-7",
        requestedAt: "2026-12-11T09:30:00Z",
        updatedAt: "2026-12-11T09:30:00Z",
        worker: null,
        answer: { choice: "Yes" },
        summary: "Atlas has your answer and hands it to halcyon-labs:scout.",
      },
    });
  });

  test("says Withdrawn for a dismissal, and names no one when no worker is known", async () => {
    const fakes = new FakePorts();
    const answers = new AtlasAnswers(fakes.atlas, fakes.clock);
    const withdrawn = await answers.answer(
      { id: "q-7" },
      AtlasAnswers.DISMISS,
      "",
      "d",
      "r",
      {},
    );
    expect((withdrawn.request as { summary: string }).summary).toBe(
      "Withdrawn.",
    );
    const answered = await answers.answer(
      { id: "q-7" },
      "",
      "North",
      "d",
      "r",
      {},
    );
    expect((answered.request as { summary: string }).summary).toBe(
      "Atlas has your answer and hands it to the session that asked.",
    );
  });

  test("refuses a question without its id, and passes Atlas's refusal on", async () => {
    const fakes = new FakePorts();
    const answers = new AtlasAnswers(fakes.atlas, fakes.clock);
    await expect(
      answers.answer({ id: "Q 7" }, "Yes", "", "d", "r", {}),
    ).rejects.toThrow("an Atlas question needs its id");
    fakes.atlas.posted = () => {
      throw new Error("Atlas refused the answer (409): already answered");
    };
    await expect(
      answers.answer({ id: "q-7" }, "Yes", "", "d", "r", {}),
    ).rejects.toThrow("Atlas refused the answer (409): already answered");
  });
});
