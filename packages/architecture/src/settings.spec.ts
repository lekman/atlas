import { describe, expect, it } from "bun:test";

import { SettingsFile } from "./settings";

describe("SettingsFile", () => {
  it("has defaults without a file", () => {
    expect(SettingsFile.parse(null)).toEqual({
      adopted: [],
      known: {},
      warnings: {},
      baseline: {},
    });
  });

  it("reads the baseline, and refuses one that is not lists of paths", () => {
    const text = JSON.stringify({ baseline: { "style/x": ["a.ts"] } });
    expect(SettingsFile.parse(text).baseline).toEqual({ "style/x": ["a.ts"] });
    expect(() =>
      SettingsFile.parse(JSON.stringify({ baseline: { "style/x": "a.ts" } })),
    ).toThrow("baseline style/x must be a list of paths");
  });

  it("reads adopted folders and known counts", () => {
    const text = JSON.stringify({
      adopted: ["packages/a/**"],
      known: { "line-cap": { "a.ts": 2 } },
    });
    expect(SettingsFile.parse(text).known["line-cap"]?.["a.ts"]).toBe(2);
  });

  it("reads warning counts", () => {
    const text = JSON.stringify({
      warnings: { "logic-static-classes": { "a.ts": 3 } },
    });
    expect(
      SettingsFile.parse(text).warnings["logic-static-classes"]?.["a.ts"],
    ).toBe(3);
  });

  it("refuses a count that is not a whole number above zero", () => {
    expect(() =>
      SettingsFile.parse(JSON.stringify({ known: { r: { p: 0 } } })),
    ).toThrow();
    expect(() =>
      SettingsFile.parse(
        JSON.stringify({ warnings: { noFloatingPromises: { p: 1.5 } } }),
      ),
    ).toThrow();
    expect(() =>
      SettingsFile.parse(
        JSON.stringify({ warnings: { "line-cap": { p: 1 } } }),
      ),
    ).toThrow("not line-cap");
    expect(() =>
      SettingsFile.parse(JSON.stringify({ adopted: [1] })),
    ).toThrow();
    expect(() =>
      SettingsFile.parse(JSON.stringify({ adopted: "packages/**" })),
    ).toThrow();
  });
});
