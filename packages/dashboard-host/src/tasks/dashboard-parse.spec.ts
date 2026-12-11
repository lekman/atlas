import { describe, expect, test } from "bun:test";
import { DashboardParse } from "./dashboard-parse";
import { DASHBOARD } from "./tests/fakes";
import { Fast } from "../core/tests/fast";

const HEADINGS = {
  "halcyon labs": "halcyon",
  "kestrel freight": "kestrel",
  "larchwood studio": "larchwood",
};

describe("DashboardParse", () => {
  // The expected items are what sync_tasks.parse gave for the same file.
  test("reads Focus, Tomorrow and Future, and stops at the next section", () => {
    const items = DashboardParse.parse(DASHBOARD, "2026-12-11", HEADINGS);
    expect(
      items.map((item) => [
        item.customer,
        item.band,
        item.day,
        item.title,
        item.done,
        item.order,
      ]),
    ).toEqual([
      ["halcyon", "today", "2026-12-11", "Cut-over plan", false, 1],
      ["halcyon", "today", "2026-12-11", "Send the weekly report", true, 2],
      [
        "kestrel",
        "today",
        "2026-12-11",
        "🟡 Route review 📅 10:00 – 10:30",
        false,
        3,
      ],
      ["larchwood", "tomorrow", "2026-12-14", "⚪🔄 Logo pass", false, 4],
      ["other", "future", "2026-12-16", "🟢 Quarterly review", false, 5],
    ]);
    expect(items[0]).toEqual({
      customer: "halcyon",
      band: "today",
      day: "2026-12-11",
      title: "Cut-over plan",
      done: false,
      priority: "high",
      flags: ["blocked"],
      key: "HAL-12",
      link: "https://halcyon.example/browse/HAL-12",
      meeting: null,
      order: 1,
      ref: "d9f38b06fa8f",
      details: "Projects/Halcyon Labs/Cut-over.md",
    });
    expect(items[2]).toMatchObject({
      meeting: { start: "10:00", end: "10:30" },
      priority: "medium",
      ref: "155fbd61c7a5",
    });
    expect(items[3]).toMatchObject({ flags: ["active"], ref: "345859e3e7b8" });
  });

  test("puts an Unscheduled section in the unscheduled band", () => {
    const markdown = [
      "## Focus",
      "### Unscheduled — no day assigned",
      "#### Meridian Bank",
      "- [ ] Draft the proposal",
    ].join("\n");
    expect(DashboardParse.parse(markdown, "2026-12-11", {})[0]).toMatchObject({
      band: "unscheduled",
      day: null,
      customer: "other",
    });
  });

  test("shortens a long title and drops the ticket key and the full stop", () => {
    const long = `- [ ] ${"word ".repeat(50)}`;
    const keyed =
      "- [ ] [KES-7](http://kestrel.example/KES-7) Fix the depot feed.";
    const items = DashboardParse.parse(
      ["### Friday 11 December", long, keyed].join("\n"),
      "2026-12-11",
      {},
    );
    expect(Array.from(items[0]?.title as string).length).toBe(178);
    expect(items[0]?.title).toEndWith(" wo…");
    expect(items[1]).toMatchObject({
      title: "Fix the depot feed",
      key: "KES-7",
      link: null,
    });
  });

  test("keeps a details link that is no web address, decoded", () => {
    const line =
      "- [ ] Plan [Details](https://web/x.md) [details](Halcyon%20Labs/Plan%C3%A9.md)";
    expect(
      DashboardParse.parse(
        `### Friday 11 December\n${line}`,
        "2026-12-11",
        {},
      )[0]?.details,
    ).toBe("Halcyon Labs/Plané.md");
  });
});

describe("DashboardParse on long headings", () => {
  test("reads a client heading full of stars or spaces in one pass", () => {
    const dashboard = (heading: string) =>
      [
        "## Focus",
        "### Friday 11 December",
        heading,
        "- [ ] Plan the yard",
      ].join("\n");
    const stars = Fast.run(() =>
      DashboardParse.parse(
        dashboard(`#### ${Fast.repeat("*")}x`),
        "2026-12-11",
        HEADINGS,
      ),
    );
    expect(stars.map((item) => item.customer)).toEqual(["other"]);
    const spaces = Fast.run(() =>
      DashboardParse.parse(
        dashboard(`#### a${Fast.repeat("  ")}b`),
        "2026-12-11",
        HEADINGS,
      ),
    );
    expect(spaces.map((item) => item.customer)).toEqual(["other"]);
    const named = DashboardParse.parse(
      dashboard("####  **Halcyon Labs** "),
      "2026-12-11",
      HEADINGS,
    );
    expect(named.map((item) => item.customer)).toEqual(["halcyon"]);
  });
});
