import { describe, expect, it } from "bun:test";

import { FinanceRefresh } from "./finance-refresh";

describe("FinanceRefresh", () => {
  it("marks the opening in the render where Radar opens, and keeps it until it closes", () => {
    const old = { code: "tool_error", message: "old" };
    const closed = { open: false, at: 1000, failure: null };
    const opened = FinanceRefresh.opening(closed, true, 2000, old);
    expect(opened).toEqual({ open: true, at: 2000, failure: old });
    expect(FinanceRefresh.opening(opened, true, 3000, null)).toBe(opened);
    expect(FinanceRefresh.opening(opened, false, 4000, null)).toEqual({
      open: false,
      at: 2000,
      failure: old,
    });
  });

  it("is refreshing while open until a pack or a new failure answers after Radar opened", () => {
    const old = { code: "tool_error", message: "old" };
    const opening = { open: true, at: 2000, failure: old };
    // The pack and the failure kept from before Radar closed.
    expect(
      FinanceRefresh.refreshing(true, { liveAt: 1000, failure: old }, opening),
    ).toBe(true);
    expect(
      FinanceRefresh.refreshing(true, { liveAt: null, failure: old }, opening),
    ).toBe(true);
    // A pack read since, or a new failure since.
    expect(
      FinanceRefresh.refreshing(true, { liveAt: 3000, failure: null }, opening),
    ).toBe(false);
    const fresh = { code: "tool_error", message: "new" };
    expect(
      FinanceRefresh.refreshing(
        true,
        { liveAt: 1000, failure: fresh },
        opening,
      ),
    ).toBe(false);
    expect(
      FinanceRefresh.refreshing(false, { liveAt: 1000, failure: old }, opening),
    ).toBe(false);
  });
});
