import { describe, expect, test } from "bun:test";
import { AtlasAnswers } from "./atlas-answers";
import { CommanderAnswers } from "./commander-answers";
import { FakePorts } from "./tests/commander-fakes";

const answers = (fakes: FakePorts) => {
  const ports = fakes.ports();
  return new CommanderAnswers(
    ports,
    new AtlasAnswers(ports.atlas, ports.clock),
  );
};

const TASK_ASK = {
  kind: "task",
  ask: " Which  support system? ",
  ref: "db:t-1",
  worker: "scout",
  customer: "halcyon",
  title: "Pick",
};

describe("CommanderAnswers.answer", () => {
  test("sends the answer to Commander with the ask, cleaned", async () => {
    const fakes = new FakePorts();
    fakes.tasks.answer = () => ({ blocked: false });
    const got = await answers(fakes).answer({
      ask: TASK_ASK,
      answer: { choice: " Zendesk ", text: "  ", always: true },
      ref: "db:t-1",
      id: "dash-0123456789ab",
    });
    expect(fakes.commander.sent[0]?.body).toEqual({
      id: "dash-0123456789ab",
      action: "answer",
      ref: "db:t-1",
      ask: {
        kind: "task",
        ask: "Which support system?",
        ref: "db:t-1",
        worker: "scout",
        customer: "halcyon",
        title: "Pick",
      },
      answer: { choice: "Zendesk", always: true },
      requestedAt: "2026-12-11T09:30:00Z",
    });
    expect(got).toEqual({
      ok: true,
      request: {
        id: "dash-0123456789ab",
        action: "answer",
        state: "received",
        summary: "",
        worker: null,
        updatedAt: "2026-12-11T09:30:00Z",
        ref: "db:t-1",
        requestedAt: "2026-12-11T09:30:00Z",
      },
    });
  });

  test("refuses an ask, an answer or a ref it cannot send", async () => {
    const fakes = new FakePorts();
    const answer = { choice: "Yes" };
    await expect(
      answers(fakes).answer({ ask: { kind: "mail" }, answer }),
    ).rejects.toThrow("ask.kind must be task, commander or question");
    await expect(
      answers(fakes).answer({ ask: TASK_ASK, answer: "Yes" }),
    ).rejects.toThrow("answer must be an object with choice, text or both");
    await expect(
      answers(fakes).answer({ ask: TASK_ASK, answer: { choice: " " } }),
    ).rejects.toThrow("answer needs a choice, text or answers");
    await expect(
      answers(fakes).answer({ ask: TASK_ASK, answer, ref: "db:T 1" }),
    ).rejects.toThrow("ref must be db:<task id> or ask:<kind>:<id>");
  });

  test("sends an Atlas question's answer to Atlas, part by part", async () => {
    const fakes = new FakePorts();
    await answers(fakes).answer({
      ask: { kind: "atlas", id: "q-1" },
      answer: { answers: { "Which depot?": " North ", "Blank?": " " } },
      ref: "ask:atlas:q-1",
    });
    expect(fakes.commander.sent).toEqual([]);
    expect(fakes.atlas.sent[0]?.body).toEqual({
      answers: { "Which depot?": "North" },
    });
  });

  test("unblocks the task it answers, forcing past a claim", async () => {
    const fakes = new FakePorts();
    fakes.tasks.answer = (tool) =>
      tool === "task_get"
        ? { blocked: true, revision: 4, claimedBy: "scout" }
        : { ok: true };
    const got = await answers(fakes).answer({
      ask: TASK_ASK,
      answer: { text: "Use the shared inbox" },
      ref: "db:t-1",
      id: "dash-0123456789ab",
    });
    expect(got).not.toHaveProperty("warning");
    expect(fakes.tasks.calls[1]).toEqual({
      tool: "task_update",
      args: {
        by: "Dashboard",
        id: "t-1",
        revision: 4,
        blocked: false,
        blockedOn: null,
        note: "Tobias answered dash-0123456789ab: Use the shared inbox",
        force: true,
      },
    });
  });
});
