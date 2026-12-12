import { describe, expect, test } from "bun:test";
import { TranscriptBytes } from "./transcript-bytes";

const bytes = (text: string) => new TextEncoder().encode(text);
const lines = (body: string, start: number, after: number) => {
  const [complete, from, cursor] = TranscriptBytes.completeLines(
    bytes(body),
    start,
    after,
  );
  return [new TextDecoder().decode(complete), from, cursor];
};

// Ported from test_herdr.py CompleteLines.
describe("CompleteLines", () => {
  test("from the cursor keeps every line", () => {
    expect(lines("a\nb\n", 10, 10)).toEqual(["a\nb\n", 10, 14]);
  });

  test("a cut on a line start keeps the first line", () => {
    expect(lines("\nthird\n", 12, 0)).toEqual(["third\n", 13, 19]);
  });

  test("a cut inside a line drops its part", () => {
    expect(lines("ond\nthird\n", 9, 0)).toEqual(["third\n", 13, 19]);
  });

  test("a line still being written waits for the next read", () => {
    expect(lines('a\n{"half', 10, 10)).toEqual(["a\n", 10, 12]);
  });

  test("a cut with no newline reads nothing", () => {
    expect(lines("middle", 5, 0)).toEqual(["", 11, 11]);
  });

  // Not in the Python test: positions count bytes, not characters.
  test("positions count bytes", () => {
    expect(lines("é\nb\n", 0, 0)).toEqual(["é\nb\n", 0, 5]);
  });
});

// Not in the Python tests: the byte steps `thread` takes.
describe("TranscriptBytes", () => {
  test("split keeps the rest after the last split whole", () => {
    const parts = TranscriptBytes.split(bytes("a\nb\nc\nd\ne\nf\n"), 4).map(
      (p) => new TextDecoder().decode(p),
    );
    expect(parts).toEqual(["a", "b", "c", "d", "e\nf\n"]);
    expect(TranscriptBytes.split(bytes("a"), 4).length).toBe(1);
    expect(TranscriptBytes.split(bytes(""), 4).length).toBe(1);
  });

  test("digits are one or more ASCII digits", () => {
    expect(TranscriptBytes.isDigits(bytes("19"))).toBe(true);
    expect(TranscriptBytes.isDigits(bytes(""))).toBe(false);
    expect(TranscriptBytes.isDigits(bytes("1 "))).toBe(false);
    expect(TranscriptBytes.isDigits(bytes("٣"))).toBe(false);
    expect(TranscriptBytes.isDigits(undefined)).toBe(false);
  });

  test("text replaces a bad sequence and keeps a byte order mark", () => {
    expect(TranscriptBytes.text(new Uint8Array([0x61, 0xff, 0x62]))).toBe(
      "a�b",
    );
    expect(TranscriptBytes.text(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toBe(
      "﻿a",
    );
  });

  test("lines that hold only ASCII whitespace are left out", () => {
    expect(TranscriptBytes.lines(bytes("a\n \t\r\n\nb\n"))).toEqual(["a", "b"]);
    expect(TranscriptBytes.lines(bytes(" \n"))).toEqual([" "]);
  });
});
