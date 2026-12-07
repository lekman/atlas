import { describe, expect, test } from "bun:test";

import { FinanceWords } from "./finance";
import type { MonthHours } from "./types";

describe("FinanceWords", () => {
  test("writes money with a true minus and grouped thousands", () => {
    expect(FinanceWords.money(12400.4, "£")).toBe("£12,400");
    expect(FinanceWords.money(-1200, "£")).toBe("−£1,200");
    expect(FinanceWords.hours(12.46)).toBe("12.5 h");
  });

  test("hangs a loss below the zero line", () => {
    const { zero, bars } = FinanceWords.bars([
      { month: "Jan", amount: 300 },
      { month: "Feb", amount: -100 },
    ]);
    expect(zero).toBe(75);
    expect(bars).toEqual([
      { label: "Jan", amount: 300, top: 0, height: 75, below: false },
      { label: "Feb", amount: -100, top: 75, height: 25, below: true },
    ]);
  });

  test("months with nothing in them draw no bars and a zero line at the foot", () => {
    expect(FinanceWords.bars([{ month: "Jan", amount: 0 }])).toEqual({
      zero: 0,
      bars: [{ label: "Jan", amount: 0, top: 0, height: 0, below: false }],
    });
  });

  test("lists clients with hours in the order given, then the rest", () => {
    const months: MonthHours[] = [
      { month: "Jan", hours: { kestrel: 10, other: 2 } },
      { month: "Feb", hours: { halcyon: 4 } },
    ];
    expect(
      FinanceWords.hourClients(months, ["halcyon", "kestrel", "meridian"]),
    ).toEqual(["halcyon", "kestrel", "other"]);
  });

  test("a row's share of the widest", () => {
    expect(FinanceWords.share(30, 120)).toBe(25);
    expect(FinanceWords.share(30, 0)).toBe(0);
  });
});
