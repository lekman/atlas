import { describe, expect, it } from "bun:test";

import { SettingsFile } from "./settings";

describe("SettingsFile", () => {
  it("has defaults without a file", () => {
    expect(SettingsFile.parse(null)).toEqual({ adopted: [], known: {} });
  });

  it("reads adopted folders and known counts", () => {
    const text = JSON.stringify({
      adopted: ["packages/a/**"],
      known: { "line-cap": { "a.ts": 2 } },
    });
    expect(SettingsFile.parse(text).known["line-cap"]?.["a.ts"]).toBe(2);
  });

  it("refuses a count that is not a whole number above zero", () => {
    expect(() =>
      SettingsFile.parse(JSON.stringify({ known: { r: { p: 0 } } })),
    ).toThrow();
    expect(() =>
      SettingsFile.parse(JSON.stringify({ adopted: [1] })),
    ).toThrow();
    expect(() =>
      SettingsFile.parse(JSON.stringify({ adopted: "packages/**" })),
    ).toThrow();
  });
});
