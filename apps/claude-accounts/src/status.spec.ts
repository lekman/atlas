import { describe, expect, test } from "bun:test";

import { type AccountStatus, statusLine, statusReport } from "./status";

const home = "/Users/example";

/** The day a reset falls on in this machine's time zone, as the status line writes it. */
const localDay = (at: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(
    new Date(at),
  );

describe("status report", () => {
  const now = new Date("2026-11-09T12:00:00.000Z");
  const account = (
    name: string,
    overrides: Partial<AccountStatus> = {},
  ): AccountStatus => ({
    name,
    directory: `${home}/.claude-${name}`,
    loggedIn: true,
    email: "you@example.com",
    usageLimit: null,
    liveSessions: 0,
    problem: null,
    ...overrides,
  });
  const limit = {
    kind: "weekly" as const,
    resetsAt: "2026-11-10T18:00:00.000Z",
    at: "2026-11-09T11:07:13.085Z",
  };

  test("needs nobody while one account is free and all are logged in", () => {
    const report = statusReport(
      [account("ultra-a", { usageLimit: limit }), account("ultra-b")],
      "/accounts.json",
      now,
    );
    expect(report.needsOwner).toBe(false);
    expect(report.reasons).toEqual([]);
    expect(report.version).toBe(1);
    expect(report.checkedAt).toBe("2026-11-09T12:00:00.000Z");
  });

  test("needs the owner when an account is logged out or every account is limited", () => {
    const loggedOut = statusReport(
      [
        account("ultra-a"),
        account("ultra-b", {
          loggedIn: false,
          email: null,
          problem: "logged-out",
        }),
      ],
      "/accounts.json",
      now,
    );
    expect(loggedOut.needsOwner).toBe(true);
    expect(loggedOut.reasons[0]).toContain("claude-accounts login ultra-b");
    const limited = statusReport(
      [
        account("ultra-a", { usageLimit: limit }),
        account("ultra-b", { usageLimit: limit }),
      ],
      "/accounts.json",
      now,
    );
    expect(limited.reasons).toEqual(["Every account is at a usage limit"]);
  });

  test("one line per account says login, limit and live sessions", () => {
    expect(statusLine(account("ultra-b", { liveSessions: 1 }))).toBe(
      "ultra-b: logged in as you@example.com; no usage limit; 1 live session",
    );
    expect(
      statusLine(
        account("ultra-a", {
          loggedIn: false,
          email: null,
          problem: "logged-out",
          usageLimit: limit,
          liveSessions: 2,
        }),
      ),
    ).toMatch(
      new RegExp(
        `^ultra-a: NOT logged in; weekly limit, resets ${localDay(limit.resetsAt)} \\d\\d:\\d\\d; 2 live sessions$`,
      ),
    );
  });

  test("the line gives the share used that Claude Code last read, with no session", () => {
    expect(
      statusLine(
        account("ultra-a", {
          usage: {
            at: "2026-11-09T11:30:00.000Z",
            session: null,
            weekly: { percent: 44, resetsAt: "2026-11-10T18:00:00.000Z" },
          },
        }),
      ),
    ).toBe(
      "ultra-a: logged in as you@example.com; no usage limit; weekly 44% used, as of 2026-11-09 11:30 UTC; 0 live sessions",
    );
  });
});
