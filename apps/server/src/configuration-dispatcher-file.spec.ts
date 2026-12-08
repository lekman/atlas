import { describe, expect, test } from "bun:test";

import { parseDispatcherFile } from "./configuration-dispatcher-file";

describe("the dispatcher file", () => {
  test("lays what it sets over the defaults", () => {
    const { settings, by, sweepOpenAlerts } = parseDispatcherFile(
      JSON.stringify({
        rules: { "merge-approved": "on" },
        mergeMethods: { default: "merge", "Example-Org": "rebase" },
        by: "dispatcher-test",
      }),
    );
    expect(settings.rules).toEqual({
      "merge-approved": "on",
      "fix-failed-checks": "on",
      "alert-by-severity": "on",
      "nudge-idle-with-work": "dry",
    });
    expect(settings.defaultMergeMethod).toBe("merge");
    expect(settings.mergeMethods).toEqual({ "example-org": "rebase" });
    expect(settings.maxAgeHours).toBe(24);
    expect(by).toBe("dispatcher-test");
    expect(sweepOpenAlerts).toBeUndefined();
  });

  test("keeps a sweep turned off", () => {
    expect(
      parseDispatcherFile(JSON.stringify({ sweepOpenAlerts: false }))
        .sweepOpenAlerts,
    ).toBe(false);
  });

  test("refuses a mode, a method or a field it does not know", () => {
    expect(() =>
      parseDispatcherFile(
        JSON.stringify({ rules: { "merge-approved": "yes" } }),
      ),
    ).toThrow("does not match");
    expect(() =>
      parseDispatcherFile(
        JSON.stringify({ mergeMethods: { default: "fast" } }),
      ),
    ).toThrow("does not match");
    expect(() => parseDispatcherFile(JSON.stringify({ rule: {} }))).toThrow(
      "does not match",
    );
    expect(() => parseDispatcherFile("{")).toThrow("not JSON");
  });
});
