// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { describe, expect, it } from "bun:test";
import {
  samplePendingQuestion,
  sampleQuestionsCall,
  sampleWaitingQuestion,
} from "@atlas/fixtures";

import { AskQuestions } from "./ask-questions";

const inputOf = (steps: readonly { role: string; input?: string }[]) =>
  steps.find((s) => s.role === "tool")?.input ?? null;

describe("AskQuestions.read", () => {
  it("reads each question with its header, its choices and the recommended one", () => {
    const [q] = AskQuestions.read(inputOf(samplePendingQuestion))!;
    expect(q?.header).toBe("Depot queue");
    expect(q?.multiSelect).toBe(false);
    expect(q?.options.map((o) => o.title)).toEqual([
      "depot-new",
      "yard-new",
      "Leave them on depot-old",
    ]);
    expect(q?.options[0]).toMatchObject({
      label: "depot-new (Recommended)",
      recommended: true,
    });
    expect(q?.options[1]?.recommended).toBe(false);
  });

  it("reads every question of a call, and which take several answers", () => {
    const questions = AskQuestions.read(inputOf(sampleQuestionsCall))!;
    expect(questions.map((q) => [q.header, q.multiSelect])).toEqual([
      ["Gate 4", false],
      ["Notify", true],
    ]);
  });

  it("reads nothing from an input the host cut short, or of another shape", () => {
    const whole = inputOf(samplePendingQuestion)!;
    const cut = `${whole.slice(0, 200)}\n…\n${whole.slice(-200)}`;
    expect(AskQuestions.read(cut)).toBeNull();
    expect(AskQuestions.read('{"command": "ls"}')).toBeNull();
    expect(AskQuestions.read('{"questions": [{"header": "x"}]}')).toBeNull();
    expect(AskQuestions.read(null)).toBeNull();
  });

  it("reads the Recommended mark in any case, and a label of many spaces in time with its length", () => {
    const read = (label: string) =>
      AskQuestions.read(
        JSON.stringify({
          questions: [{ question: "Go?", options: [{ label }] }],
        }),
      )?.[0]?.options[0];
    expect(read("Ship it (recommended)")).toMatchObject({
      title: "Ship it",
      recommended: true,
    });
    const started = performance.now();
    expect(read(`a${" ".repeat(100000)}b`)?.recommended).toBe(false);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it("leaves out a choice with no label", () => {
    const [q] = AskQuestions.read(
      JSON.stringify({
        questions: [
          {
            question: "Go?",
            options: [{ label: "Yes" }, { description: "no label" }],
          },
        ],
      }),
    )!;
    expect(q?.options.map((o) => o.label)).toEqual(["Yes"]);
    expect(q?.header).toBe("");
  });
});

describe("AskQuestions.waitingIndex", () => {
  const [depot] = AskQuestions.read(inputOf(samplePendingQuestion))!;
  const gates = AskQuestions.read(inputOf(sampleQuestionsCall))!;
  const both = [depot!, ...gates];
  const waiting = (question: string, options: string[] = []) => ({
    question,
    options,
  });

  it("finds Herdr's question, which ends with its choices in brackets", () => {
    expect(
      AskQuestions.waitingIndex(both, waiting(sampleWaitingQuestion.question)),
    ).toBe(0);
  });

  it("finds a question Herdr cut short, or wrote without its Markdown", () => {
    expect(
      AskQuestions.waitingIndex(
        both,
        waiting("Which queue should the depot alerts move…"),
      ),
    ).toBe(0);
    expect(
      AskQuestions.waitingIndex(
        both,
        waiting(
          "Which queue should the depot alerts move to? depot-new is empty today.",
        ),
      ),
    ).toBe(0);
    expect(AskQuestions.waitingIndex(both, waiting("Which"))).toBe(-1);
  });

  it("finds a question by its choices when no question's words match", () => {
    expect(
      AskQuestions.waitingIndex(
        both,
        waiting("Gate 4", ["Skip gate 4", "Add the route (Recommended)"]),
      ),
    ).toBe(1);
  });

  it("finds none when two questions offer the same choices and no words match", () => {
    const [logs, debug] = AskQuestions.read(
      JSON.stringify({
        questions: [
          {
            question: "Enable request logs?",
            options: [{ label: "Yes" }, { label: "No" }],
          },
          {
            question: "Enable debug logs?",
            options: [{ label: "Yes" }, { label: "No" }],
          },
        ],
      }),
    )!;
    const pair = [logs!, debug!];
    expect(
      AskQuestions.waitingIndex(pair, waiting("Logs", ["Yes", "No"])),
    ).toBe(-1);
    expect(
      AskQuestions.waitingIndex(
        pair,
        waiting("Enable debug logs? (Yes · No)", ["Yes", "No"]),
      ),
    ).toBe(1);
  });

  it("finds none when the terminal waits on nothing", () => {
    expect(AskQuestions.waitingIndex(both, null)).toBe(-1);
  });
});
