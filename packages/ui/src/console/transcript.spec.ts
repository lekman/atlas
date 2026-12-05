import { describe, expect, it } from "bun:test";

import { Transcript, type TranscriptBook } from "./transcript";

const step = (id: string, text = id) => ({
  id,
  role: "assistant",
  at: "2026-10-19T07:00:00.000Z",
  text,
});

describe("Transcript.read", () => {
  it("reads the host's answer and drops steps it cannot show", () => {
    expect(
      Transcript.read({
        address: "server/t8",
        sessionId: "s1",
        size: 120,
        from: 0,
        entries: [step("a"), { role: "user" }, null],
      }),
    ).toEqual({ sessionId: "s1", size: 120, from: 0, entries: [step("a")] });
  });

  it("reads an older host's answer, which has no cursor", () => {
    expect(Transcript.read({ address: "t8", entries: [] })).toEqual({
      sessionId: null,
      size: null,
      from: null,
      entries: [],
    });
  });

  it("is null for anything else", () => {
    expect(Transcript.read("hc get didn't print JSON")).toBeNull();
    expect(Transcript.read({ address: "t8" })).toBeNull();
  });
});

describe("Transcript.args", () => {
  it("reads the end first, then from where the last read ended", () => {
    expect(Transcript.args("server/t8", null)).toEqual({
      address: "server/t8",
      detail: true,
      limit: Transcript.LIMIT,
    });
    expect(
      Transcript.args("server/t8", { sessionId: "s", size: 99, entries: [] })
        .after,
    ).toBe(99);
  });
});

describe("Transcript.merge", () => {
  const book: TranscriptBook = {
    sessionId: "s1",
    size: 100,
    entries: [step("a"), step("b")],
  };

  it("adds what was written since the last read", () => {
    const next = Transcript.merge(
      book,
      { sessionId: "s1", size: 140, from: 100, entries: [step("c")] },
      100,
    );
    expect(next.entries.map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(next.size).toBe(140);
  });

  it("keeps the same book when nothing is new", () => {
    expect(
      Transcript.merge(
        book,
        { sessionId: "s1", size: 100, from: 100, entries: [] },
        100,
      ),
    ).toBe(book);
  });

  it("starts again for a new session or a read that did not carry on", () => {
    const fresh = { sessionId: "s2", size: 30, from: 0, entries: [step("x")] };
    expect(Transcript.merge(book, fresh, 100).entries).toEqual([step("x")]);
    const cut = { sessionId: "s1", size: 900, from: 400, entries: [step("y")] };
    expect(Transcript.merge(book, cut, 100).entries).toEqual([step("y")]);
  });

  it("reads a new session's end again, as the old cursor skipped its start", () => {
    const fresh = {
      sessionId: "s2",
      size: 300,
      from: 100,
      entries: [step("z")],
    };
    const next = Transcript.merge(book, fresh, 100);
    expect(next.size).toBeNull();
    expect(Transcript.args("server/t8", next)).not.toHaveProperty("after");
  });

  it("takes an older host's whole answer each time", () => {
    const old = { sessionId: null, size: null, from: null, entries: [] };
    expect(Transcript.merge(book, old, undefined).entries).toEqual([]);
  });

  it("never adds a step it already has", () => {
    const next = Transcript.merge(
      book,
      { sessionId: "s1", size: 120, from: 100, entries: [step("b")] },
      100,
    );
    expect(next.entries.map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("keeps only the newest steps", () => {
    const many = Array.from({ length: Transcript.KEEP + 5 }, (_, i) =>
      step(`s${i}`),
    );
    const next = Transcript.merge(
      null,
      { sessionId: "s1", size: 1, from: 0, entries: many },
      undefined,
    );
    expect(next.entries).toHaveLength(Transcript.KEEP);
    expect(next.entries[0]?.id).toBe("s5");
  });
});
