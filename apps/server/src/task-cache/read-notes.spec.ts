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
});
