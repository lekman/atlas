import { describe, expect, test } from "bun:test";

import {
  sampleTranscript,
  sampleTranscriptSession,
} from "./terminal-transcript";

describe("sampleTranscript", () => {
  test("gives every step an id of its own", () => {
    const ids = sampleTranscript.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("answers every tool call with a result, after it", () => {
    sampleTranscript.forEach((step, i) => {
      if (step.role !== "tool") return;
      const answered = sampleTranscript.findIndex(
        (later) =>
          later.role === "result" && later.toolUseId === step.toolUseId,
      );
      expect(answered).toBeGreaterThan(i);
    });
  });

  test("is oldest first", () => {
    const times = sampleTranscript.map((step) => Date.parse(step.at));
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  test("belongs to a session id Claude Code would write", () => {
    expect(sampleTranscriptSession).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });
});
