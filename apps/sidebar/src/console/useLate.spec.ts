import { describe, expect, it } from "bun:test";

import { probe } from "./tests/probe";
import { useLate } from "./useLate";

describe("useLate", () => {
  it("is not late on the first render, whatever the read holds", () => {
    expect(probe(() => useLate({ data: null, failure: null }))).toBe(false);
    expect(probe(() => useLate({ data: { items: [] }, failure: null }))).toBe(
      false,
    );
  });
});
