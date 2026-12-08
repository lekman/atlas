import { describe, expect, test } from "bun:test";

import { checksOf, eventText } from "./github-labels";

describe("event text", () => {
  test("is built from the event and number alone", () => {
    expect(eventText({ event: "ci_failed", number: 148 })).toBe(
      "Pull request #148: checks failed",
    );
    expect(eventText({ event: "approved", number: 148 })).toBe(
      "Pull request #148 approved",
    );
    expect(eventText({ event: "conflict", number: 148 })).toBe(
      "Pull request #148: merge conflict",
    );
    expect(eventText({ event: "merged", number: 148 })).toBe(
      "Pull request #148 merged",
    );
    expect(eventText({ event: "issue_assigned", number: 391 })).toBe(
      "Issue #391 assigned",
    );
    expect(eventText({ event: "issue_closed", number: 391 })).toBe(
      "Issue #391 closed",
    );
  });

  test("names an event it does not know by its words", () => {
    expect(eventText({ event: "label_added", number: 5 })).toBe(
      "#5: label added",
    );
  });

  test("maps checks as the contract suggests", () => {
    expect(checksOf("SUCCESS")).toBe("passing");
    expect(checksOf("FAILURE")).toBe("failing");
    expect(checksOf("ERROR")).toBe("failing");
    expect(checksOf("PENDING")).toBe("pending");
    expect(checksOf("EXPECTED")).toBe("pending");
    expect(checksOf(null)).toBe("none");
  });
});
