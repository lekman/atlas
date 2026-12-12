import { describe, expect, test } from "bun:test";
import { DashboardInsert, UNSCHEDULED } from "./dashboard-insert";
import { DashboardScan } from "./dashboard-scan";

const FILE = [
  "## Focus",
  "### Friday 11 December",
  "#### Halcyon Labs",
  "- [ ] Open one",
  "- [x] Done one",
  "",
  "> [!note]- Tomorrow",
  "> [!note]- Future",
  "> ### Wednesday 16 December",
];

describe("DashboardInsert", () => {
  test("finds a day that is there", () => {
    expect(
      DashboardInsert.targetDay(
        FILE,
        DashboardScan.scan(FILE),
        "today",
        "2026-12-11",
      )[0],
    ).toBe(1);
  });

  test("makes Tomorrow's day under its callout, named for the next working day", () => {
    const [at, lines] = DashboardInsert.targetDay(
      FILE,
      DashboardScan.scan(FILE),
      "tomorrow",
      "2026-12-11",
    );
    expect(at).toBe(8);
    expect(lines.slice(6, 9)).toEqual([
      "> [!note]- Tomorrow",
      ">",
      "> ### Monday 14 December",
    ]);
  });

  test("makes the Unscheduled section at the end of the Future callout", () => {
    const [at, lines] = DashboardInsert.targetDay(
      FILE,
      DashboardScan.scan(FILE),
      "backlog",
      "2026-12-11",
    );
    expect(at).toBe(10);
    expect(lines.slice(9)).toEqual([">", `> ${UNSCHEDULED}`]);
  });

  test("refuses when there is no callout to hold the day", () => {
    const bare = ["## Focus", "### Friday 11 December"];
    expect(() =>
      DashboardInsert.targetDay(
        bare,
        DashboardScan.scan(bare),
        "tomorrow",
        "2026-12-11",
      ),
    ).toThrow("there is no Tomorrow callout; let /planner create it first");
    const none = ["## Focus"];
    expect(() =>
      DashboardInsert.targetDay(
        none,
        DashboardScan.scan(none),
        "today",
        "2026-12-11",
      ),
    ).toThrow("there is no today section in Dashboard.md");
  });

  test("puts an item after the group's last open item", () => {
    expect(
      DashboardInsert.insertItem(
        FILE,
        1,
        "Halcyon Labs",
        ["- [ ] Moved"],
        "",
      ).slice(2, 6),
    ).toEqual([
      "#### Halcyon Labs",
      "- [ ] Open one",
      "- [ ] Moved",
      "- [x] Done one",
    ]);
  });

  test("makes the client's group at the end of the day", () => {
    expect(
      DashboardInsert.insertItem(
        FILE,
        1,
        "Kestrel Freight",
        ["- [ ] Moved"],
        "",
      ).slice(4, 10),
    ).toEqual([
      "- [x] Done one",
      "",
      "#### Kestrel Freight",
      "",
      "- [ ] Moved",
      "",
    ]);
  });
});
