import { describe, expect, test } from "bun:test";

import { BackfillImport } from "./backfill-import";

// Invented rows for invented clients.
const line = (fields: Record<string, unknown> = {}) =>
  JSON.stringify({
    date: "2026-10-14",
    clientId: "kestrel",
    effort: "M",
    value: "high",
    estimated: true,
    ...fields,
  });

describe("BackfillImport", () => {
  test("reads each good line as a row", () => {
    const parsed = BackfillImport.parse(
      [
        line(),
        line({
          clientId: "halcyon",
          effort: null,
          value: null,
          estimated: false,
        }),
      ].join("\n"),
    );
    expect(parsed).toEqual({
      rows: [
        {
          date: "2026-10-14",
          clientId: "kestrel",
          effort: "M",
          businessValue: "high",
          estimated: 1,
        },
        {
          date: "2026-10-14",
          clientId: "halcyon",
          effort: null,
          businessValue: null,
          estimated: 0,
        },
      ],
      skipped: 0,
    });
  });

  test("skips and counts lines that are not JSON, lack a field, carry a title or hold an unknown value", () => {
    const text = [
      "{broken",
      line({ date: "14 October" }),
      line({ effort: "XXL" }),
      line({ value: 5 }),
      line({ title: "A task" }),
      JSON.stringify({ date: "2026-10-14" }),
      "",
      line(),
    ].join("\n");
    const parsed = BackfillImport.parse(text);
    expect(parsed.skipped).toBe(6);
    expect(parsed.rows).toHaveLength(1);
  });
});
