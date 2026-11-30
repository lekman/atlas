import { describe, expect, test } from "bun:test";

import type { TaskRecords } from "../task-source";
import { failureName, ReadNotes } from "./read-notes";

const empty: TaskRecords = {
  clients: [],
  workstreams: [],
  items: [],
  claims: [],
  skipped: 0,
};

describe("ReadNotes", () => {
  test("names a failure by its code, then its class, and never by its message", () => {
    expect(failureName({ code: "ECONNREFUSED", message: "secret" })).toBe(
      "ECONNREFUSED",
    );
    expect(ReadNotes.failureName(new TypeError("secret"))).toBe("TypeError");
    expect(ReadNotes.failureName({ code: "has spaces in it" })).toBe(
      "unknown error",
    );
    expect(ReadNotes.failureName("text")).toBe("unknown error");
  });

  test("two equal reads have one fingerprint, and a skipped count alone does not change it", () => {
    expect(ReadNotes.fingerprint(empty)).toBe(
      ReadNotes.fingerprint({ ...empty, skipped: 3 }),
    );
  });

  test("a new claim, or an action on another item, changes the fingerprint; a later time alone does not", () => {
    const acted = (itemId: string, at: string) => ({
      ...empty,
      acted: [{ itemId, by: "tracking", at }],
    });
    const first = ReadNotes.fingerprint(acted("webhooks", "2026-10-24T11:00Z"));
    expect(ReadNotes.fingerprint(acted("webhooks", "2026-10-24T11:30Z"))).toBe(
      first,
    );
    expect(
      ReadNotes.fingerprint(acted("rate-limits", "2026-10-24T11:30Z")),
    ).not.toBe(first);
    expect(
      ReadNotes.fingerprint({
        ...empty,
        claims: [{ itemId: "webhooks", claimedBy: "tracking" }],
      }),
    ).not.toBe(ReadNotes.fingerprint(empty));
  });
});
