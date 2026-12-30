import { describe, expect, it } from "bun:test";
import type { CommanderRequest, WaitingItem } from "@atlas/ui/sidebar";

import { AskAnswer } from "./ask-answer";

const request = (
  id: string,
  action: CommanderRequest["action"],
  requestedAt: string,
  title?: string,
): CommanderRequest => ({
  id,
  ref: "db:t-1",
  action,
  state: "received",
  requestedAt,
  ...(title ? { title } : {}),
});

const ask: WaitingItem = {
  kind: "task",
  ref: "db:t-1",
  ask: "Tobias: which depot?",
};

describe("AskAnswer", () => {
  it("keeps an answer when a later status request goes to the same task", () => {
    const records = {
      a: request("a", "answer", "2026-12-30T08:00:00Z", "Tobias: which depot?"),
      b: request("b", "status", "2026-12-30T09:00:00Z", "Depot"),
    };
    expect(AskAnswer.latest(records, ask)?.id).toBe("a");
  });

  it("does not take an answer to an earlier ask on the same task", () => {
    const records = {
      a: request("a", "answer", "2026-12-30T08:00:00Z", "Tobias: which van?"),
    };
    expect(AskAnswer.latest(records, ask)).toBeNull();
  });

  it("counts an answer kept without a title, and the newest of several", () => {
    const records = {
      a: request("a", "answer", "2026-12-29T08:00:00Z"),
      b: request(
        "b",
        "answer",
        "2026-12-30T08:00:00Z",
        "Tobias:  which depot?",
      ),
    };
    expect(AskAnswer.latest(records, ask)?.id).toBe("b");
    expect(AskAnswer.latest({}, { kind: "question" })).toBeNull();
  });
});
