import { describe, expect, test } from "bun:test";

import { noSessionSource, notReadYet, unappliedHealth } from "./session-health";

const counts = {
  source: "files" as const,
  files: 3,
  live: 2,
  limited: 1,
  skipped: 1,
  lastReadAt: "2026-10-24T09:00:00.000Z",
};

describe("session health", () => {
  test("is fine and empty with no sessions folder, and failed before the first read", () => {
    expect(noSessionSource).toMatchObject({ source: "none", ok: true });
    expect(notReadYet).toMatchObject({
      source: "files",
      ok: false,
      error: "the sessions folder has not been read yet",
    });
  });

  test("keeps a read's counts, with nothing matched", () => {
    expect(unappliedHealth(counts, null)).toEqual({
      ...counts,
      ok: true,
      matched: 0,
      unknownDocked: 0,
      ambiguous: 0,
      error: null,
    });
    expect(unappliedHealth(counts, "broken")).toMatchObject({
      ok: false,
      error: "broken",
    });
  });
});
