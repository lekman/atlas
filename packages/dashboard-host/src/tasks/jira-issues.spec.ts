import { describe, expect, test } from "bun:test";
import { JiraIssues } from "./jira-issues";

describe("JiraIssues", () => {
  test("keeps only the headline fields", () => {
    const issue = {
      key: "HAL-12",
      fields: {
        summary: "x".repeat(250),
        status: {
          name: "In Progress",
          statusCategory: { key: "indeterminate" },
        },
        priority: { name: "High" },
        issuetype: { name: "Story" },
        parent: { key: "HAL-1" },
        duedate: "2026-12-18",
        updated: "2026-12-11T09:00:00.000+0000",
        description: "never copied",
      },
    };
    expect(JiraIssues.item(issue, "https://halcyon.example")).toEqual({
      key: "HAL-12",
      url: "https://halcyon.example/browse/HAL-12",
      summary: "x".repeat(200),
      status: "In Progress",
      category: "indeterminate",
      priority: "High",
      type: "Story",
      parent: "HAL-1",
      due: "2026-12-18",
      updated: "2026-12-11T09:00:00.000+0000",
    });
  });

  test("gives null for missing parts, and Python's errors for a broken issue", () => {
    expect(
      JiraIssues.item({ key: "KES-3", fields: { status: null } }, "https://k")
        .status,
    ).toBeNull();
    expect(() => JiraIssues.item({ fields: {} }, "https://k")).toThrow("'key'");
    expect(() =>
      JiraIssues.item({ key: "KES-3", fields: null }, "https://k"),
    ).toThrow("'NoneType' object has no attribute 'get'");
  });

  test("prints the summary line as Python's json.dumps", () => {
    expect(JiraIssues.summary({ ok: true, items: [1, 2] })).toBe(
      '{"ok": true, "issues": 2, "error": null}',
    );
    expect(
      JiraIssues.summary({ ok: false, items: [], error: "http_401" }),
    ).toBe('{"ok": false, "issues": 0, "error": "http_401"}');
  });
});
