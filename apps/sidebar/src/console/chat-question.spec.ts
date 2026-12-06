import { describe, expect, it } from "bun:test";
import { beamKey } from "@atlas/ui/console";
import type { AskAnswer, WaitingItem } from "@atlas/ui/sidebar";

import type { BeamRow } from "./beam-rows";
import { type BeamAnswering, ChatQuestion } from "./chat-question";

const question: WaitingItem = {
  kind: "herdr",
  id: "server/t8",
  ask: "Which queue first? (depot-new (Recommended) · yard-new)",
  options: [],
  herdr: { address: "server/t8", mode: "question" },
};
const permission: WaitingItem = {
  kind: "herdr",
  id: "server/t9",
  ask: "Do you want to proceed?",
  options: [{ label: "Approve" }, { label: "Reject" }],
  herdr: { address: "server/t9", mode: "permission" },
};
const rows: BeamRow[] = [
  { item: permission, client: null },
  { item: question, client: null },
];

/** Beam with these rows, recording each answer it is asked to send. */
const beam = (pending: string | null = null, failed: string | null = null) => {
  const sent: Array<[WaitingItem, AskAnswer]> = [];
  const value: BeamAnswering = {
    rows,
    answering: {
      pending,
      failed,
      answer: async (item, given) => {
        sent.push([item, given]);
        return true;
      },
    },
  };
  return { value, sent };
};

describe("ChatQuestion.ask", () => {
  it("finds Beam's ask for the question the terminal waits on", () => {
    expect(ChatQuestion.ask(rows, "server/t8")).toBe(question);
  });

  it("finds none for a permission prompt, another terminal, or before Beam has read", () => {
    expect(ChatQuestion.ask(rows, "server/t9")).toBeNull();
    expect(ChatQuestion.ask(rows, "server/t2")).toBeNull();
    expect(ChatQuestion.ask(null, "server/t8")).toBeNull();
    expect(ChatQuestion.ask(rows, null)).toBeNull();
  });
});

describe("ChatQuestion.answering", () => {
  it("gives the chat Herdr's words for the question, to send back", () => {
    expect(ChatQuestion.answering(beam().value, "server/t8")?.waiting).toEqual({
      question: question.ask!,
      options: [],
    });
  });

  it("answers through Beam's own ask, with the choice's label", async () => {
    const { value, sent } = beam();
    await ChatQuestion.answering(value, "server/t8")?.onAnswer({
      choice: "depot-new (Recommended)",
    });
    await ChatQuestion.answering(value, "server/t8")?.onAnswer({
      text: "Ask the depot crew",
    });
    expect(sent).toEqual([
      [question, { choice: "depot-new (Recommended)" }],
      [question, { text: "Ask the depot crew" }],
    ]);
  });

  it("waits while Beam sends an answer to this ask, and says why the last one did not go", () => {
    const own = ChatQuestion.answering(
      beam(beamKey(question), "Not sent.").value,
      "server/t8",
    );
    expect(own).toMatchObject({ pending: true, failed: "Not sent." });
    const other = ChatQuestion.answering(
      beam(beamKey(permission)).value,
      "server/t8",
    );
    expect(other?.pending).toBe(false);
  });

  it("gives nothing when the terminal waits on no question", () => {
    expect(ChatQuestion.answering(beam().value, "server/t2")).toBeNull();
  });
});
