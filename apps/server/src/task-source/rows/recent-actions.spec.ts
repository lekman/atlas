import { describe, expect, test } from "bun:test";

import { RecentActions } from "./recent-actions";

const now = new Date("2026-10-24T12:00:00Z");
const since = RecentActions.since(now);
const open = new Set(["webhooks", "rate-limits"]);

describe("RecentActions", () => {
  test("the window is two hours", () => {
    expect(since.toISOString()).toBe("2026-10-24T10:00:00.000Z");
  });

  test("keeps the latest action per item and author, most recent first", () => {
    expect(
      RecentActions.of(
        [
          { item_id: "webhooks", by: "tracking", at: "2026-10-24T10:30:00Z" },
          {
            item_id: "rate-limits",
            by: "tracking",
            at: new Date("2026-10-24T11:00:00Z"),
          },
          { item_id: "webhooks", by: "tracking", at: "2026-10-24T11:30:00Z" },
          { item_id: "webhooks", by: "courier", at: "2026-10-24T10:15:00Z" },
        ],
        open,
        since,
      ),
    ).toEqual([
      { itemId: "webhooks", by: "tracking", at: "2026-10-24T11:30:00.000Z" },
      { itemId: "rate-limits", by: "tracking", at: "2026-10-24T11:00:00.000Z" },
      { itemId: "webhooks", by: "courier", at: "2026-10-24T10:15:00.000Z" },
    ]);
  });

  test("leaves out old actions, items not open, and rows with no author or time", () => {
    expect(
      RecentActions.of(
        [
          { item_id: "webhooks", by: "tracking", at: "2026-10-24T09:59:59Z" },
          { item_id: "shipped", by: "tracking", at: "2026-10-24T11:00:00Z" },
          { item_id: "webhooks", by: null, at: "2026-10-24T11:00:00Z" },
          { item_id: "webhooks", by: "  ", at: "2026-10-24T11:00:00Z" },
          { item_id: "webhooks", by: "tracking", at: "not a time" },
        ],
        open,
        since,
      ),
    ).toEqual([]);
  });
});
