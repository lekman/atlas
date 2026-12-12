import { describe, expect, test } from "bun:test";
import { DashboardLines } from "./dashboard-lines";
import { DashboardScan } from "./dashboard-scan";
import { DASHBOARD } from "./tests/fakes";

describe("DashboardScan", () => {
  const lines = DASHBOARD.split("\n");
  const records = DashboardScan.scan(lines);

  test("records bands, days, clients and items inside ## Focus only", () => {
    expect(
      records.map((record) => [
        record.at,
        record.kind,
        record.band,
        record.client ?? null,
      ]),
    ).toEqual([
      [4, "day", "today", null],
      [6, "client", "today", "Halcyon Labs"],
      [8, "item", "today", "Halcyon Labs"],
      [10, "item", "today", "Halcyon Labs"],
      [12, "client", "today", "Kestrel Freight"],
      [14, "item", "today", "Kestrel Freight"],
      [16, "band", "tomorrow", null],
      [17, "day", "tomorrow", null],
      [19, "client", "tomorrow", "Larchwood Studio"],
      [21, "item", "tomorrow", "Larchwood Studio"],
      [22, "item", "tomorrow", "Larchwood Studio"],
      [24, "band", "future", null],
      [25, "day", "future", null],
      [27, "client", "future", "Meridian Bank"],
      [29, "item", "future", "Meridian Bank"],
    ]);
    expect(records[3]?.done).toBe(true);
  });

  test("finds one item by ref, and refuses none or two", () => {
    expect(
      DashboardScan.find(records, DashboardLines.lineRef(lines[14] ?? "")).at,
    ).toBe(14);
    expect(() => DashboardScan.find(records, "000000000000")).toThrow(
      "that item changed or moved since the last sync",
    );
    const twice = DashboardScan.scan([
      "## Focus",
      "### Friday",
      "- [ ] Same",
      "- [ ] Same",
    ]);
    expect(() =>
      DashboardScan.find(twice, DashboardLines.lineRef("- [ ] Same")),
    ).toThrow("two identical lines match that item");
  });

  test("takes an item's indented lines with it", () => {
    expect(DashboardScan.blockEnd(lines, 8)).toBe(10);
    expect(DashboardScan.blockEnd(lines, 14)).toBe(15);
  });
});
