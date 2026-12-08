import { describe, expect, it } from "bun:test";

import { ToolResults } from "./results";

describe("ToolResults.data", () => {
  it("hands back a value that is not an object as it is", () => {
    expect(ToolResults.data("text")).toBe("text");
    expect(ToolResults.data(null)).toBeNull();
  });

  it("skips a null structuredContent for the payload", () => {
    expect(ToolResults.data({ structuredContent: null, payload: 2 })).toBe(2);
  });

  it("hands back a result without content as it is", () => {
    const result = { other: 1 };
    expect(ToolResults.data(result)).toBe(result);
  });

  it("joins the text parts, and keeps text that is not JSON", () => {
    expect(
      ToolResults.data({ content: [{ text: '{"a":' }, { text: "1}" }, null] }),
    ).toEqual({ a: 1 });
    expect(ToolResults.data({ content: [{ text: "not json" }] })).toBe(
      "not json",
    );
  });
});

describe("ToolResults.cachedAt", () => {
  it("reads the cache time as a number or a date string", () => {
    expect(ToolResults.cachedAt({ cache: { storedAt: 5 } })).toBe(5);
    expect(
      ToolResults.cachedAt({ cache: { storedAt: "2026-11-01T10:00:00Z" } }),
    ).toBe(Date.parse("2026-11-01T10:00:00Z"));
  });

  it("is null without a usable cache time", () => {
    expect(ToolResults.cachedAt({ cache: { storedAt: "soon" } })).toBeNull();
    expect(ToolResults.cachedAt({})).toBeNull();
    expect(ToolResults.cachedAt(null)).toBeNull();
  });
});
