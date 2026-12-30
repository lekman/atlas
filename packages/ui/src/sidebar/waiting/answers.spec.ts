import { describe, expect, it } from "bun:test";

import { AskAnswers, YES_NO_OPTIONS } from "./answers";

describe("AskAnswers", () => {
  it("offers the asker's options, the recommended one first, at most four", () => {
    const item = {
      kind: "question" as const,
      options: [
        { label: "Later" },
        { label: "Now", recommended: true },
        { label: "later" },
        { label: "Never" },
        { label: "Tomorrow" },
        { label: "Next week" },
      ],
    };
    expect(AskAnswers.options(item).map((o) => o.label)).toEqual([
      "Now",
      "Later",
      "Never",
      "Tomorrow",
    ]);
  });

  it("offers yes and no for a closed question, nothing for an open one", () => {
    const item = { kind: "question" as const };
    expect(AskAnswers.offered(item, "Restart the waiter?")).toEqual([
      ...YES_NO_OPTIONS,
    ]);
    expect(AskAnswers.offered(item, "Which client is it for?")).toEqual([]);
  });

  it("hides an answered ask for ten minutes, then shows it late", () => {
    const sent = { state: "received", requestedAt: "2026-12-30T08:00:00Z" };
    expect(AskAnswers.view(sent, new Date("2026-12-30T08:05:00Z"))).toBe(
      "hide",
    );
    expect(AskAnswers.view(sent, new Date("2026-12-30T08:11:00Z"))).toBe(
      "late",
    );
    expect(AskAnswers.view({ ...sent, state: "failed" }, new Date())).toBe(
      "show",
    );
  });
});
