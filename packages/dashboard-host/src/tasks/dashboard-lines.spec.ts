import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { DashboardLines } from "./dashboard-lines";
import { Fast } from "../core/tests/fast";

describe("DashboardLines", () => {
  test("drops callout prefixes and trailing space", () => {
    expect(DashboardLines.content("> > - [ ] Ship it  ")).toBe("- [ ] Ship it");
    expect(DashboardLines.content(">>### Friday")).toBe("### Friday");
  });

  test("strips Markdown to plain words", () => {
    expect(
      DashboardLines.stripMarkdown(
        "**[HAL-12](https://x/HAL-12)**  _cut-over_ `plan`",
      ),
    ).toBe("HAL-12 cut-over plan");
  });

  test("hashes the stripped line", () => {
    const expected = createHash("sha1")
      .update("- [ ] Ship it", "utf8")
      .digest("hex")
      .slice(0, 12);
    expect(DashboardLines.lineRef("  - [ ] Ship it ")).toBe(expected);
  });

  test("reads a day heading and guesses its year", () => {
    expect(DashboardLines.dayOf("Friday 11 December", "2026-12-11")).toBe(
      "2026-12-11",
    );
    expect(
      DashboardLines.dayOf("monday 4 JANUARY — planning", "2026-12-11"),
    ).toBe("2027-01-04");
    expect(DashboardLines.dayOf("Monday 1 December", "2027-01-04")).toBe(
      "2026-12-01",
    );
    expect(DashboardLines.dayOf("Monday 31 February", "2026-12-11")).toBeNull();
    expect(DashboardLines.dayOf("Today 11 December", "2026-12-11")).toBe(
      "2026-12-11",
    );
    expect(DashboardLines.dayOf("Friday 11 Decembre", "2026-12-11")).toBeNull();
    expect(DashboardLines.dayOf("Friday 11 Mayé", "2026-12-11")).toBeNull();
    expect(DashboardLines.dayOf("Unscheduled", "2026-12-11")).toBeNull();
  });

  test("lists links in order", () => {
    expect(DashboardLines.links("[a](b) and [Details](c%20d.md)")).toEqual([
      ["a", "b"],
      ["Details", "c%20d.md"],
    ]);
  });
});

describe("DashboardLines on long brackets", () => {
  test("reads links in one pass when brackets never close", () => {
    const open = `[${Fast.repeat("[\\")}`;
    expect(Fast.run(() => DashboardLines.links(open))).toEqual([]);
    expect(Fast.run(() => DashboardLines.stripMarkdown(open))).toBe(open);
    const half = `[\\](${Fast.repeat("[(](")}`;
    expect(Fast.run(() => DashboardLines.links(half))).toEqual([]);
  });

  test("keeps every link of a long line", () => {
    const line = Fast.repeat("[a](b) ", 10_000);
    expect(Fast.run(() => DashboardLines.links(line))).toHaveLength(10_000);
    expect(Fast.run(() => DashboardLines.stripMarkdown(line))).toBe(
      Fast.repeat("a ", 10_000).trim(),
    );
  });
});
