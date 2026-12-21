import { describe, expect, it } from "bun:test";

import { pickUpdate, readSuggestions } from "./model";

describe("pickUpdate", () => {
  it("keeps an intention request's action, and reads an unknown one as status", () => {
    expect(pickUpdate({ action: "intention" }).action).toBe("intention");
    expect(pickUpdate({ action: "sing" }).action).toBe("status");
  });
});

describe("readSuggestions", () => {
  it("takes a db: ref with grades from the fixed lists, and drops the rest", () => {
    expect(
      readSuggestions([
        { ref: "db:t-1", value: "high", effort: "S", why: "Quick win" },
        { ref: "vault:t-2", value: "high", effort: "S" },
        { ref: "db:t-3", value: "huge", effort: "S" },
      ]),
    ).toEqual([
      { ref: "db:t-1", value: "high", effort: "S", why: "Quick win" },
    ]);
    expect(readSuggestions("none")).toBeUndefined();
  });
});
