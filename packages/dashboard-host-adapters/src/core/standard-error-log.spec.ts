import { describe, expect, test } from "bun:test";
import { StandardErrorLog } from "./standard-error-log";

describe("StandardErrorLog", () => {
  test("tags each line as the Python host did", () => {
    const lines: string[] = [];
    new StandardErrorLog((line) => lines.push(line)).write(
      "worklist",
      "failed:",
      "no vault",
    );
    expect(lines).toEqual(["[dashboard-mcp] worklist failed: no vault"]);
  });
});
