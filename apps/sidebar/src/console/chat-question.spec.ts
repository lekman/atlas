// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import { beamKey, type HerdrAnswer, HerdrAskForms } from "@atlas/ui/console";
import type { WaitingItem } from "@atlas/ui/sidebar";

import type { BeamRow } from "./beam-rows";
import { type BeamAnswering, ChatQuestion } from "./chat-question";

const question: WaitingItem = {
  kind: "herdr",
  id: "server/t8",
  ask: "Which queue first?",
  options: [],
  herdr: { address: "server/t8", mode: "question" },
};
const permission: WaitingItem = {
  kind: "herdr",
  id: "server/t9",
  ask: "approve Bash: mkdir -p yard",
  options: [{ label: "Yes" }, { label: "No" }],
  herdr: { address: "server/t9", mode: "permission" },
};
const unread: WaitingItem = {
  kind: "herdr",
  id: "server/t7",
  ask: "Waiting in its terminal",
  herdr: { address: "server/t7", mode: "question" },
};
const questionForm = HerdrAskForms.of({
  kind: "question",
  message: "answer: Which queue first? (depot-new · yard-new)",
  question: "Which queue first?",
  options: ["depot-new", "yard-new"],
});
const permissionForm = HerdrAskForms.of({
  kind: "permission",
  message: "approve Bash: mkdir -p yard",
  options: ["Yes", "No"],
  otherOption: "No, and tell Claude what to do differently",
});
const rows: BeamRow[] = [
  { item: permission, client: null, form: permissionForm },
  { item: question, client: null, form: questionForm },
  { item: unread, client: null, form: null },
];

/** Beam with these rows, recording each answer it is asked to send. */
const beam = (pending: string | null = null, failed: string | null = null) => {
  const sent: Array<[WaitingItem, HerdrAnswer]> = [];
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
  it("finds Beam's ask with a form for the terminal: a question or a permission prompt", () => {
    expect(ChatQuestion.ask(rows, "server/t8")?.item).toBe(question);
    expect(ChatQuestion.ask(rows, "server/t9")?.item).toBe(permission);
  });

  it("finds none for a prompt with no form, another terminal, or before Beam has read", () => {
    expect(ChatQuestion.ask(rows, "server/t7")).toBeNull();
    expect(ChatQuestion.ask(rows, "server/t2")).toBeNull();
    expect(ChatQuestion.ask(null, "server/t8")).toBeNull();
    expect(ChatQuestion.ask(rows, null)).toBeNull();
  });
});

describe("ChatQuestion.answering", () => {
  it("names the draft by the terminal's address, as Beam and the Map do, not by the agent", () => {
    expect(ChatQuestion.answering(beam().value, "server/t9")?.draft).toBe(
      "server/t9\napprove Bash: mkdir -p yard",
    );
    expect(ChatQuestion.answering(beam().value, "server/t8")?.draft).toBe(
      "server/t8\nWhich queue first?",
    );
  });

  it("gives the chat the ask's form", () => {
    expect(ChatQuestion.answering(beam().value, "server/t8")?.form).toBe(
      questionForm!,
    );
  });

  it("answers through Beam's own ask: a question's replies, and a permission prompt's row or words", async () => {
    const { value, sent } = beam();
    const reply = {
      question: "Which queue first?",
      picks: ["yard-new"],
      other: "",
    };
    await ChatQuestion.answering(value, "server/t8")?.onSend([reply]);
    await ChatQuestion.answering(value, "server/t9")?.onSend([
      {
        question: "Approve Bash: mkdir -p yard",
        picks: [],
        other: "Use depot",
      },
    ]);
    expect(sent).toEqual([
      [question, { replies: [reply] }],
      [permission, { text: "Use depot" }],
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

  it("gives nothing when the terminal waits on nothing the form can answer", () => {
    expect(ChatQuestion.answering(beam().value, "server/t2")).toBeNull();
    expect(ChatQuestion.answering(beam().value, "server/t7")).toBeNull();
  });
});
