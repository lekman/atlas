import { describe, expect, it } from "bun:test";

import { CachedUsage } from "./cached-usage";

const NOW = new Date("2026-12-30T08:00:00Z");

const file = (limits: unknown[], accountUuid = "account-1") => ({
  oauthAccount: { accountUuid: "account-1" },
  cachedUsageUtilization: {
    fetchedAtMs: Date.parse("2026-12-30T07:30:00Z"),
    accountUuid,
    utilization: { limits },
  },
});

describe("CachedUsage", () => {
  it("reads the weekly and session shares that have not reset", () => {
    const usage = CachedUsage.read(
      file([
        {
          kind: "session",
          percent: 16,
          resets_at: "2026-12-30T10:00:00+00:00",
        },
        {
          kind: "weekly_all",
          percent: 44,
          resets_at: "2027-01-02T00:00:00+00:00",
        },
        {
          kind: "weekly_scoped",
          percent: 3,
          resets_at: "2027-01-02T00:00:00+00:00",
        },
      ]),
      NOW,
    );
    expect(usage).toEqual({
      at: "2026-12-30T07:30:00.000Z",
      session: { percent: 16, resetsAt: "2026-12-30T10:00:00.000Z" },
      weekly: { percent: 44, resetsAt: "2027-01-02T00:00:00.000Z" },
    });
    expect(CachedUsage.limit(usage)).toBeNull();
  });

  it("leaves out a window that has reset since it was read", () => {
    const usage = CachedUsage.read(
      file([
        {
          kind: "weekly_all",
          percent: 90,
          resets_at: "2026-12-29T18:00:00+00:00",
        },
      ]),
      NOW,
    );
    expect(usage?.weekly).toBeNull();
  });

  it("reads nothing for another account, no cache, or an odd shape", () => {
    expect(CachedUsage.read(file([], "account-2"), NOW)).toBeNull();
    expect(CachedUsage.read({}, NOW)).toBeNull();
    expect(CachedUsage.read(null, NOW)).toBeNull();
    expect(
      CachedUsage.read(file([{ kind: "weekly_all", percent: "lots" }]), NOW)
        ?.weekly,
    ).toBeNull();
    expect(
      CachedUsage.read(
        file([
          {
            kind: "weekly_all",
            percent: -5,
            resets_at: "2027-01-02T00:00:00Z",
          },
        ]),
        NOW,
      )?.weekly,
    ).toBeNull();
    const broken = file([]);
    broken.cachedUsageUtilization.fetchedAtMs = 1e20;
    expect(CachedUsage.read(broken, NOW)).toBeNull();
  });

  it("calls a used-up window a limit, the weekly one first", () => {
    const usage = CachedUsage.read(
      file([
        { kind: "session", percent: 100, resets_at: "2026-12-30T10:00:00Z" },
        { kind: "weekly_all", percent: 100, resets_at: "2027-01-02T00:00:00Z" },
      ]),
      NOW,
    );
    expect(CachedUsage.limit(usage)).toEqual({
      kind: "weekly",
      resetsAt: "2027-01-02T00:00:00.000Z",
      at: "2026-12-30T07:30:00.000Z",
    });
  });
});
