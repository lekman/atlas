import { describe, expect, it } from "bun:test";

import { Lines } from "./lines";

describe("Lines.one", () => {
  it("joins line breaks with a space and trims the ends", () => {
    expect(Lines.one("  first\r\nsecond\n")).toBe("first second");
    expect(Lines.one("   ")).toBe("");
  });
});
