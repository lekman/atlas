import { describe, expect, it } from "bun:test";

import { TranscriptPoll } from "./transcript-poll";

const step = (id: string) => ({
  id,
  role: "assistant",
  at: "2026-10-19T07:00:00.000Z",
  text: id,
});
const answer = (from: number, size: number, ids: string[], after?: number) => ({
  ok: true as const,
  value: {
    value: {
      address: "server/t8",
      sessionId: "s1",
      from,
      size,
      entries: ids.map(step),
    },
    after,
  },
});

describe("TranscriptPoll", () => {
  it("adds each read's new steps to the chat", () => {
    const first = TranscriptPoll.next(
      TranscriptPoll.WAITING,
      answer(0, 50, ["a"]),
    );
    const second = TranscriptPoll.next(first, answer(50, 80, ["b"], 50));
    expect(second.state).toBe("live");
    expect(TranscriptPoll.view(second).entries?.map((e) => e.id)).toEqual([
      "a",
      "b",
    ]);
  });

  it("keeps the chat and says why when a read fails", () => {
    const first = TranscriptPoll.next(
      TranscriptPoll.WAITING,
      answer(0, 50, ["a"]),
    );
    const failed = TranscriptPoll.next(first, {
      ok: false,
      error: { code: "tool_error", message: "hc get timed out" },
    });
    expect(TranscriptPoll.view(failed)).toEqual({
      entries: [step("a")],
      state: "unreachable",
      reason: "hc get timed out.",
    });
  });

  it("calls an answer without a transcript unreachable, and backs off on it", () => {
    const odd = {
      ok: true as const,
      value: { value: "text", after: undefined },
    };
    expect(TranscriptPoll.next(TranscriptPoll.WAITING, odd).state).toBe(
      "unreachable",
    );
    expect(TranscriptPoll.good(odd.value)).toBe(false);
    expect(TranscriptPoll.good(answer(0, 1, []).value)).toBe(true);
  });

  it("knows when a terminal has no Claude transcript, so the screen shows", () => {
    for (const message of [
      "no Claude transcript found for server/t8",
      "server/t8 isn't running Claude Code",
      "server/t8 has no running program",
    ])
      expect(TranscriptPoll.missing({ code: "tool_error", message })).toBe(
        true,
      );
    expect(
      TranscriptPoll.missing({ code: "server_unavailable", message: "" }),
    ).toBe(false);
  });

  it("shows nothing read yet as waiting", () => {
    expect(TranscriptPoll.view(TranscriptPoll.WAITING)).toEqual({
      entries: null,
      state: "waiting",
    });
  });
});
