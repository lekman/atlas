import { describe, expect, it } from "bun:test";
import type { WaitingItem } from "@atlas/ui/sidebar";

import { HerdrReply } from "./herdr-reply";

const herdrAsk = (
  mode: "question" | "permission" | "holding",
): WaitingItem => ({
  kind: "herdr",
  id: "server/t2",
  ask: "Which queue first?",
  herdr: { address: "server/t2", mode },
});

describe("HerdrReply", () => {
  it("answers a question in its prompt, with the choice or the words", () => {
    expect(
      HerdrReply.call(herdrAsk("question"), {
        choice: "Depot",
        text: "ignored",
      }),
    ).toEqual({
      tool: "herdr_answer",
      args: {
        address: "server/t2",
        question: "Which queue first?",
        choice: "Depot",
      },
    });
    expect(
      HerdrReply.call(herdrAsk("question"), { text: "  The yard  " }),
    ).toEqual({
      tool: "herdr_answer",
      args: {
        address: "server/t2",
        question: "Which queue first?",
        text: "The yard",
      },
    });
  });

  it("answers every question of a call in one go, with each one's picks and own words", () => {
    expect(
      HerdrReply.call(herdrAsk("question"), {
        replies: [
          { question: "Which queue first?", picks: ["Depot"], other: "" },
          { question: "Which gates?", picks: ["Gate 1"], other: " the fence " },
        ],
      }),
    ).toEqual({
      tool: "herdr_answer",
      args: {
        address: "server/t2",
        question: "Which queue first?",
        answers: [
          { question: "Which queue first?", picks: ["Depot"] },
          { question: "Which gates?", picks: ["Gate 1"], other: "the fence" },
        ],
      },
    });
  });

  it("sends a holding agent a new message", () => {
    expect(
      HerdrReply.call(herdrAsk("holding"), {
        choice: "Approve",
        text: "Then restart it",
      }),
    ).toEqual({
      tool: "herdr_send",
      args: { address: "server/t2", text: "Approve\n\nThen restart it" },
    });
  });

  it("answers a permission prompt in its prompt, with a row or own words", () => {
    expect(
      HerdrReply.call(herdrAsk("permission"), { text: "Use the depot" }),
    ).toEqual({
      tool: "herdr_answer",
      args: {
        address: "server/t2",
        question: "Which queue first?",
        text: "Use the depot",
      },
    });
    expect(
      HerdrReply.call(herdrAsk("permission"), { choice: "Approve" }),
    ).toEqual({
      tool: "herdr_answer",
      args: {
        address: "server/t2",
        question: "Which queue first?",
        choice: "Approve",
      },
    });
  });

  it("leaves any other ask to Commander", () => {
    expect(
      HerdrReply.call({ kind: "question", id: "q1" }, { choice: "Yes" }),
    ).toBeNull();
    expect(
      HerdrReply.call({ kind: "herdr", id: "x" }, { choice: "Yes" }),
    ).toBeNull();
  });
});
