import { describe, expect, it } from "bun:test";

import { LabelSize } from "./label-size";
import type { PlacedLabel } from "./labels";

const label = (text: string, kind: PlacedLabel["kind"] = "task") => ({
  kind,
  text,
  detail: "ship · agent",
});

describe("LabelSize", () => {
  it("reserves room for a long ship name that wraps under its agent's", () => {
    const named = {
      ...label("Invoices", "ship"),
      detail: "The long way round past every outer moon",
    };
    expect(LabelSize.of(named).height).toBeCloseTo(16.25 + 16.3 + 14.3);
  });

  it("counts the lines a title wraps to at its spaces", () => {
    const word = "w".repeat(20);
    expect(LabelSize.lines(`${word} ${word} ${word}`, 7)).toBe(3);
    expect(LabelSize.lines("Send October invoices", 7)).toBe(1);
    expect(LabelSize.lines("x".repeat(80), 7)).toBe(3);
    expect(LabelSize.lines(`go ${"x".repeat(40)}`, 7)).toBe(3);
  });

  it("sizes a long title to the wrap width and at most three lines", () => {
    const long = label("x".repeat(400));
    const short = label("Go");
    expect(LabelSize.of(long).width).toBe(249);
    expect(LabelSize.of(long).height).toBeCloseTo(3 * 16.25 + 16.3);
    expect(LabelSize.of(short).height).toBeCloseTo(16.25 + 16.3);
  });
});
