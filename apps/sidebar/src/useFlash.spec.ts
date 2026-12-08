import { describe, expect, it } from "bun:test";

import { probe } from "./console/tests/probe";
import { useFlash } from "./useFlash";

describe("useFlash", () => {
  it("gives a function that asks for a row by ref, or for nothing", () => {
    const flash = probe(() => useFlash());
    expect(typeof flash).toBe("function");
    expect(() => flash("db:1")).not.toThrow();
    expect(() => flash(null)).not.toThrow();
  });
});
