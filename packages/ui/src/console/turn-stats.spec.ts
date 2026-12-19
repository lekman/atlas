// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { TranscriptEntry } from "./transcript";
import { TurnStats } from "./turn-stats";

const at = (seconds: number) =>
  new Date(Date.UTC(2026, 9, 19, 7, 0, seconds)).toISOString();

const steps: TranscriptEntry[] = [
  { role: "user", at: at(0), text: "Earlier turn" },
  {
    role: "assistant",
    at: at(5),
    text: "Done",
    messageId: "m0",
    outputTokens: 999,
  },
  { role: "user", at: at(10), text: "Move the alerts" },
  {
    role: "thinking",
    at: at(12),
    text: "…",
    messageId: "m1",
    outputTokens: 40,
  },
  {
    role: "tool",
    at: at(12),
    text: "List",
    messageId: "m1",
    outputTokens: 120,
  },
  { role: "result", at: at(20), text: "ok" },
  {
    role: "assistant",
    at: at(70),
    text: "Moved.",
    messageId: "m2",
    outputTokens: 300,
  },
];

describe("TurnStats.last", () => {
  it("starts at the last step in the user's turn and counts each reply once, at its largest", () => {
    expect(TurnStats.last(steps)).toEqual({
      startedAt: at(10),
      lastAt: at(70),
      tokens: 420,
    });
  });

  it("starts no turn at a task notification", () => {
    const notified: TranscriptEntry[] = [
      ...steps,
      {
        role: "user",
        at: at(80),
        text: "<task-notification><summary>Done</summary></task-notification>",
      },
    ];
    expect(TurnStats.last(notified)?.startedAt).toBe(at(10));
  });

  it("has no turn before anything was typed", () => {
    expect(TurnStats.last([])).toBeNull();
    expect(TurnStats.last([steps[1]!])).toBeNull();
  });
});

describe("TurnStats.words", () => {
  const turn = TurnStats.last(steps);

  it("idle: how long the last turn took, and its tokens", () => {
    expect(TurnStats.words(turn, false, 0)).toBe("1m 0s · ↓ 420 tokens");
  });

  it("working: the time since the turn started, at the time given", () => {
    const now = Date.parse(at(10)) + 911_000;
    expect(TurnStats.words(turn, true, now)).toBe("15m 11s · ↓ 420 tokens");
  });

  it("leaves the tokens out when there are none, and says nothing with no turn", () => {
    expect(
      TurnStats.words(
        { startedAt: at(0), lastAt: at(42), tokens: 0 },
        false,
        0,
      ),
    ).toBe("42s");
    expect(TurnStats.words(null, true, 0)).toBe("");
    expect(
      TurnStats.words({ startedAt: at(0), lastAt: at(0), tokens: 0 }, false, 0),
    ).toBe("");
  });
});

describe("TurnStats figures", () => {
  it("writes durations as Claude Code does", () => {
    expect(TurnStats.duration(9.6)).toBe("9s");
    expect(TurnStats.duration(3723)).toBe("1h 02m");
  });

  it("writes token counts in a few figures", () => {
    expect(TurnStats.count(950)).toBe("950");
    expect(TurnStats.count(266_500)).toBe("266.5k");
    expect(TurnStats.count(1_240_000)).toBe("1.2M");
  });
});
