import { describe, expect, test } from "bun:test";
import { FinancePack } from "./finance-pack";
import { Fast } from "../../core/tests/fast";

describe("FinancePack.parse", () => {
  test("reads JSON text, or the first json block of a note", () => {
    expect(FinancePack.parse('{"date": "2026-03-10"}')).toEqual({
      date: "2026-03-10",
    });
    const note =
      '# Finance\n\n```json\n{"date": "2026-03-09"}\n```\n\n```json\n{"date": "x"}\n```';
    expect(FinancePack.parse(note)).toEqual({ date: "2026-03-09" });
  });

  test("gives null for text that holds no object", () => {
    expect(FinancePack.parse("not json")).toBeNull();
    expect(FinancePack.parse("[1, 2]")).toBeNull();
    expect(FinancePack.parse("```json\n[1]\n```")).toBeNull();
    expect(FinancePack.parse("﻿{}")).toBeNull();
  });
});

describe("FinancePack.trim", () => {
  test("gives every field, null or empty when the pack lacks it", () => {
    expect(FinancePack.trim({})).toEqual({
      date: null,
      readAt: null,
      profitUnit: null,
      tiles: [],
      movements: [],
      movementsNote: null,
      forecast: { title: null, note: null, rows: [] },
      bank: null,
      equity: {},
      profitByMonth: [],
      bankByMonth: [],
      hoursByMonth: [],
    });
  });

  test("drops an empty bank, rows that are not objects, and keeps the keys in order", () => {
    const got = FinancePack.trim({
      bank: {},
      tiles: [{ s: "2 accounts", k: "Bank" }, "Bank", null],
      bankByMonth: Array.from({ length: 14 }, (_, i) => ({
        month: `m${i}`,
        amount: i,
      })),
    });
    expect(got.bank).toBeNull();
    expect(got.tiles).toEqual([{ k: "Bank", s: "2 accounts" }]);
    expect(Object.keys((got.tiles as object[])[0] as object)).toEqual([
      "k",
      "s",
    ]);
    expect((got.bankByMonth as unknown[]).length).toBe(12);
  });
});

describe("FinancePack.lastMonths", () => {
  test("keeps the rows of the last months named, rows without a month left out", () => {
    const rows = [
      { month: "2025-01", hours: 1 },
      { month: "2025-03", hours: 3 },
      { hours: 9 },
      { month: "2025-02", hours: 2 },
      { month: "2025-03", hours: 4 },
    ];
    expect(FinancePack.lastMonths(rows, 2)).toEqual([
      { month: "2025-03", hours: 3 },
      { month: "2025-02", hours: 2 },
      { month: "2025-03", hours: 4 },
    ]);
  });
});

describe("FinancePack.parse on a long note", () => {
  test("finds no block in one pass when the fence never closes", () => {
    const note = `\`\`\`json\n${Fast.repeat("\n ")}`;
    expect(Fast.run(() => FinancePack.parse(note))).toBeNull();
  });

  test("reads a block after a long run of blank lines", () => {
    const note = `\`\`\`json${Fast.repeat("\n ")}\n{"date": "2026-03-09"}\n\`\`\``;
    expect(Fast.run(() => FinancePack.parse(note))).toEqual({
      date: "2026-03-09",
    });
  });
});
