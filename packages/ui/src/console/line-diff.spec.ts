import { describe, expect, it } from "bun:test";

import { type DiffLine, LineDiff } from "./line-diff";

/** A diff written the way a unified diff prints it: " a", "-b", "+c". */
const printed = (lines: readonly DiffLine[]) =>
  lines.map(
    (l) =>
      `${l.kind === "added" ? "+" : l.kind === "removed" ? "-" : " "}${l.text}`,
  );

/** The old text and the new text a diff was made from. */
const sides = (lines: readonly DiffLine[]) => ({
  before: lines.filter((l) => l.kind !== "added").map((l) => l.text),
  after: lines.filter((l) => l.kind !== "removed").map((l) => l.text),
});

describe("LineDiff.lines", () => {
  it("keeps the lines both texts share and marks the one that changed", () => {
    expect(
      printed(
        LineDiff.lines(
          'queue: "depot-old"\ngate: 4\nretry: 3',
          'queue: "depot-new"\ngate: 4\nretry: 3',
        ),
      ),
    ).toEqual([
      '-queue: "depot-old"',
      '+queue: "depot-new"',
      " gate: 4",
      " retry: 3",
    ]);
  });

  it("finds the shortest edit, so a moved line is one removal and one addition", () => {
    const lines = LineDiff.lines("a\nb\nc\na\nb\nb\na", "c\nb\na\nb\na\nc");
    expect(LineDiff.counts(lines)).toEqual({ added: 2, removed: 3 });
    expect(sides(lines)).toEqual({
      before: ["a", "b", "c", "a", "b", "b", "a"],
      after: ["c", "b", "a", "b", "a", "c"],
    });
  });

  it("shows a new text as all added and a cleared one as all removed", () => {
    expect(printed(LineDiff.lines("", "one\ntwo"))).toEqual(["+one", "+two"]);
    expect(printed(LineDiff.lines("one\ntwo", ""))).toEqual(["-one", "-two"]);
    expect(LineDiff.lines("", "")).toEqual([]);
  });

  it("reads a newline at the end of both texts as no extra line", () => {
    expect(printed(LineDiff.lines("a\n", "a\n"))).toEqual([" a"]);
  });

  it("shows a newline at the end, added or removed, as an empty line that changed", () => {
    expect(printed(LineDiff.lines("a\n", "a"))).toEqual([" a", "-"]);
    expect(printed(LineDiff.lines("a", "a\n"))).toEqual([" a", "+"]);
    expect(LineDiff.counts(LineDiff.lines("a", "a"))).toEqual({
      added: 0,
      removed: 0,
    });
  });

  it("gives up on a shorter edit past its step limit, and still shows both texts", () => {
    const many = (prefix: string) =>
      Array.from({ length: 600 }, (_, i) => `${prefix}${i}`).join("\n");
    const lines = LineDiff.lines(many("old-"), many("new-"));
    expect(LineDiff.counts(lines)).toEqual({ added: 600, removed: 600 });
    expect(lines[0]).toEqual({ kind: "removed", text: "old-0" });
    expect(lines[600]).toEqual({ kind: "added", text: "new-0" });
  });

  it("keeps each step's copy to the diagonals it reads, however long the texts", () => {
    const old = Array.from({ length: 16000 }, (_, i) => `line-${i}`);
    const trace = LineDiff.trace(old, old.slice(1)) ?? [];
    expect(trace.map((step) => step.length)).toEqual([3, 5]);
  });

  it("finds the same edit across many steps with the copies kept short", () => {
    const before = Array.from({ length: 400 }, (_, i) => `gate ${i}`);
    const after = before.map((l, i) => (i % 3 === 0 ? `${l} moved` : l));
    const lines = LineDiff.lines(before.join("\n"), after.join("\n"));
    expect(LineDiff.counts(lines)).toEqual({ added: 134, removed: 134 });
    expect(sides(lines)).toEqual({ before, after });
  });
});

describe("LineDiff.rows", () => {
  const long = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`);

  it("keeps three lines on each side of a change and counts the rest as skipped", () => {
    const after = long.map((l, i) => (i === 6 ? "line seven" : l));
    const rows = LineDiff.rows(
      LineDiff.lines(long.join("\n"), after.join("\n")),
    );
    expect(rows[0]).toEqual({ kind: "skipped", count: 3 });
    expect(rows.at(-1)).toEqual({ kind: "skipped", count: 2 });
    expect(rows.filter((r) => r.kind === "same")).toHaveLength(6);
  });

  it("joins two changes whose context meets into one run", () => {
    const after = long.map((l, i) => (i === 2 || i === 7 ? `${l} changed` : l));
    const rows = LineDiff.rows(
      LineDiff.lines(long.join("\n"), after.join("\n")),
      2,
    );
    expect(rows.filter((r) => r.kind === "skipped")).toEqual([
      { kind: "skipped", count: 2 },
    ]);
  });

  it("is one skipped row when nothing changed", () => {
    expect(LineDiff.rows(LineDiff.lines("a\nb", "a\nb"))).toEqual([
      { kind: "skipped", count: 2 },
    ]);
  });
});
