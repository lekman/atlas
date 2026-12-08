import { describe, expect, test } from "bun:test";

import { accountUsageLimit } from "./usage";

/** A usage-limit line as Claude Code 2.1.317 writes it. */
function limitLine(at: string, rateLimitType: string, resetsAt: number) {
  return JSON.stringify({
    type: "assistant",
    timestamp: at,
    message: {
      model: "<synthetic>",
      content: [{ type: "text", text: "You've hit your weekly limit" }],
    },
    apiError: "usage_limit_reached",
    quotaLimits: { status: "rejected", resetsAt, rateLimitType },
    error: "rate_limit",
    isApiErrorMessage: true,
  });
}

const reply = (at: string) =>
  JSON.stringify({
    type: "assistant",
    timestamp: at,
    message: { content: [{ type: "text", text: "Done" }] },
  });

describe("usage limit from transcripts", () => {
  const now = new Date("2026-11-09T12:00:00.000Z");
  const resets = Date.parse("2026-11-10T18:00:00.000Z") / 1000;
  const started = Date.parse("2026-11-09T09:00:00.000Z");

  test("finds the newest limit that still holds", () => {
    const limit = accountUsageLimit(
      [
        {
          startedAt: started,
          lines: [limitLine("2026-11-09T11:07:13.085Z", "seven_day", resets)],
        },
        {
          startedAt: started,
          lines: [limitLine("2026-11-09T10:00:00.000Z", "five_hour", resets)],
        },
      ],
      now,
    );
    expect(limit).toEqual({
      kind: "weekly",
      resetsAt: "2026-11-10T18:00:00.000Z",
      at: "2026-11-09T11:07:13.085Z",
    });
  });

  test("a later reply clears it", () => {
    expect(
      accountUsageLimit(
        [
          {
            startedAt: started,
            lines: [
              limitLine("2026-11-09T10:00:00.000Z", "seven_day", resets),
              reply("2026-11-09T10:05:00.000Z"),
            ],
          },
        ],
        now,
      ),
    ).toBeNull();
  });

  test("ignores a limit from before the process started, and one that has reset", () => {
    expect(
      accountUsageLimit(
        [
          {
            startedAt: Date.parse("2026-11-09T11:30:00.000Z"),
            lines: [limitLine("2026-11-09T11:07:13.085Z", "seven_day", resets)],
          },
          {
            startedAt: null,
            lines: [
              limitLine(
                "2026-11-09T06:00:00.000Z",
                "five_hour",
                Date.parse("2026-11-09T11:00:00.000Z") / 1000,
              ),
            ],
          },
        ],
        now,
      ),
    ).toBeNull();
  });
});
