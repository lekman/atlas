import { describe, expect, test } from "bun:test";
import { WaitingAge } from "./waiting-age";

const NOW = new Date("2026-12-30T08:00:00Z");

describe("WaitingAge", () => {
  test("marks an ask that waited more than seven days, and keeps it", () => {
    const items = WaitingAge.mark(
      [
        { kind: "task", ask: "Tobias: which depot?", since: "2026-12-20" },
        { kind: "question", ask: "Restart the waiter?", since: "2026-12-25" },
        { kind: "question", ask: "No date" },
      ],
      NOW,
    );
    expect(items.map((item) => item.stale ?? false)).toEqual([
      true,
      false,
      false,
    ]);
  });

  test("never ages out an ask about money or one only the operator can do", () => {
    const old = "2026-11-01";
    const items = WaitingAge.mark(
      [
        { kind: "task", title: "Approve the £165.00 bill", since: old },
        { kind: "task", title: "Pay the hosting invoice", since: old },
        { kind: "task", ask: "Tobias: approve ¥500?", since: old },
        {
          kind: "task",
          title: "Key into the vault (identity: yours)",
          since: old,
        },
        { kind: "task", title: "An owner-only sign-off", since: old },
        { kind: "task", title: "Billing page layout", since: old },
      ],
      NOW,
    );
    expect(items.map((item) => item.stale ?? false)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });
});
