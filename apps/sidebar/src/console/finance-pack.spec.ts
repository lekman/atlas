import { describe, expect, it } from "bun:test";

import { FinancePack } from "./finance-pack";

// An invented pack, in the shape the host's admin_pack tool sends.
const pack = {
  date: "2026-03-10",
  profitUnit: "£",
  tiles: [{ k: "Bank", v: "£10,000", s: "2 accounts" }, { k: "No value" }],
  movements: [
    { date: "2026-03-10", what: "Invoice paid", amount: "£2,000" },
    { what: 4 },
  ],
  movementsNote: "The last seven days",
  forecast: {
    title: "March forecast",
    note: "Logged and estimated.",
    rows: [
      {
        client: "Halcyon Labs",
        loggedHours: 20,
        estimateHours: 40,
        amount: "£3,000",
      },
      { loggedHours: 5 },
    ],
  },
  bank: {
    total: "£10,000",
    accounts: [{ name: "Current account", amount: "£7,000" }],
  },
  equity: { checkPassed: false, cashAfterTax: -500, nextTaxDue: "2026-04-01" },
  profitByMonth: [
    { month: "2026-01", amount: -200 },
    { month: "Jan", amount: 1 },
  ],
  bankByMonth: [
    { month: "2026-01", balance: 9000, amount: 1 },
    { month: "2026-02", amount: 8000 },
  ],
  hoursByMonth: [
    { month: "2026-02", client: "Halcyon Labs", hours: 10 },
    { month: "2026-01", client: "Halcyon Labs", hours: 4 },
    { month: "2026-01", client: "Kestrel Freight", hours: 2 },
    { month: "2026-01", client: "Kestrel Freight", hours: "a lot" },
  ],
};

describe("FinancePack", () => {
  it("reads the pack into Radar's shape, dropping rows it does not know", () => {
    const finance = FinancePack.read({ pack, fetchedFor: "2026-03-10" });
    expect(finance?.unit).toBe("£");
    expect(finance?.newerUnreadable).toBe(false);
    expect(
      FinancePack.read({ pack, newerUnreadable: true })?.newerUnreadable,
    ).toBe(true);
    expect(finance?.tiles).toEqual([
      { label: "Bank", value: "£10,000", note: "2 accounts" },
    ]);
    expect(finance?.movements).toHaveLength(1);
    expect(finance?.forecast.rows).toEqual([
      { client: "Halcyon Labs", logged: 20, estimated: 40, amount: "£3,000" },
    ]);
    expect(finance?.bank?.accounts).toHaveLength(1);
    expect(finance?.profitByMonth).toEqual([
      { month: "2026-01", amount: -200 },
    ]);
    expect(finance?.bankByMonth).toEqual([
      { month: "2026-01", amount: 9000 },
      { month: "2026-02", amount: 8000 },
    ]);
    expect(finance?.hoursByMonth).toEqual([
      { month: "2026-01", hours: { "Halcyon Labs": 4, "Kestrel Freight": 2 } },
      { month: "2026-02", hours: { "Halcyon Labs": 10 } },
    ]);
  });

  it("warns as the day report does when the tax check fails", () => {
    expect(FinancePack.read({ pack })?.warning).toBe(
      "A full release does not leave enough cash for the tax due on 2026-04-01: short by £500.",
    );
    const passed = { ...pack, equity: { checkPassed: true } };
    expect(FinancePack.read({ pack: passed })?.warning).toBeNull();
    const bare = { ...pack, equity: { checkPassed: false } };
    expect(FinancePack.read({ pack: bare })?.warning).toBe(
      "A full release does not leave enough cash for the tax.",
    );
  });

  it("is refreshing while open until a read answers after Radar opened", () => {
    expect(FinancePack.refreshing(true, 1000, 2000)).toBe(true);
    expect(FinancePack.refreshing(true, null, 2000)).toBe(true);
    expect(FinancePack.refreshing(true, 3000, 2000)).toBe(false);
    expect(FinancePack.refreshing(false, 1000, 2000)).toBe(false);
  });

  it("gives null with no pack, or one without a date", () => {
    expect(FinancePack.read({ pack: null, fetchedFor: null })).toBeNull();
    expect(FinancePack.read({ pack: { profitUnit: "£" } })).toBeNull();
    expect(FinancePack.read(null)).toBeNull();
    expect(FinancePack.read("pack")).toBeNull();
  });

  it("keeps a pack with nothing in it but its date", () => {
    const finance = FinancePack.read({ pack: { date: "2026-03-10" } });
    expect(finance?.bank).toBeNull();
    expect(finance?.tiles).toEqual([]);
    expect(finance?.forecast).toEqual({ title: "", note: "", rows: [] });
  });
});
