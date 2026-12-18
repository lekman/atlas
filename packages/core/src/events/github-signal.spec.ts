import { describe, expect, it } from "bun:test";

import { GithubSignalEvent } from "./github-signal";

const signal = {
  type: "signal",
  source: "github",
  key: "github:halcyon-labs/webhooks#12:ci_failed",
  kind: "pr",
  event: "ci_failed",
  repository: "halcyon-labs/webhooks",
  number: 12,
  client: "halcyon",
  url: "https://github.com/halcyon-labs/webhooks/pull/12",
  recordIds: ["retry-webhooks"],
  at: "2026-11-09T12:00:00.000Z",
  text: "Checks failed on #12",
} satisfies GithubSignalEvent;

describe("GitHub signals", () => {
  it("accepts a pull request signal", () => {
    expect(GithubSignalEvent.safeParse(signal).success).toBe(true);
  });

  it("refuses a link that is not https, or an event name with spaces", () => {
    expect(
      GithubSignalEvent.safeParse({ ...signal, url: "http://example.com" })
        .success,
    ).toBe(false);
    expect(
      GithubSignalEvent.safeParse({ ...signal, event: "ci failed" }).success,
    ).toBe(false);
  });
});
