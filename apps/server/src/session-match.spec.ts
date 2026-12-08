import { describe, expect, test } from "bun:test";

import { matchSession, moreActive, stateOf, statusFor } from "./session-match";
import { agent, session } from "./tests/session-fixtures";

describe("matching a session to an agent", () => {
  const agents = [
    agent("invoices", "Invoices"),
    agent("tracker-sync", "Tracker sync"),
    agent("release", "Release"),
    agent("release-notes", "Release notes"),
  ];

  test("by id or name, without regard to case", () => {
    expect(matchSession(agents, "INVOICES").agentId).toBe("invoices");
    expect(matchSession(agents, " tracker SYNC ").agentId).toBe("tracker-sync");
  });

  test("by the id or name followed by a hyphen", () => {
    expect(matchSession(agents, "invoices-69").agentId).toBe("invoices");
    expect(matchSession(agents, "Tracker sync-2").agentId).toBe("tracker-sync");
    expect(matchSession(agents, "invoicesX").agentId).toBeUndefined();
  });

  test("exact beats prefix, and the longer prefix wins", () => {
    expect(matchSession(agents, "release-notes").agentId).toBe("release-notes");
    expect(matchSession(agents, "release-notes-3").agentId).toBe(
      "release-notes",
    );
    expect(matchSession(agents, "release-7").agentId).toBe("release");
  });

  test("two agents matching equally name nobody", () => {
    const twins = [agent("harbour", "Pier"), agent("harbour-two", "Harbour")];
    expect(matchSession(twins, "harbour")).toEqual({ ambiguous: true });
    expect(matchSession(agents, "lighthouse")).toEqual({ ambiguous: false });
  });

  test("the most active session wins, then the latest change", () => {
    const busy = session({ status: "busy" });
    const waiting = session({ status: "waiting", statusUpdatedAt: 9 });
    const idleLater = session({ statusUpdatedAt: 5 });
    expect(moreActive(busy, waiting)).toBe(true);
    expect(moreActive(waiting, idleLater)).toBe(true);
    expect(moreActive(idleLater, session())).toBe(true);
    expect(moreActive(session(), idleLater)).toBe(false);
  });
});

describe("session states", () => {
  test("a held usage limit makes a session limited", () => {
    expect(stateOf(session({ status: "busy" }))).toBe("busy");
    expect(
      stateOf({
        ...session(),
        usageLimit: {
          kind: "weekly",
          at: "2026-10-24T08:00:00Z",
          resetsAt: null,
        },
      }),
    ).toBe("limited");
  });

  test("each state has an agent status and a note", () => {
    expect(statusFor.limited).toEqual({
      to: "blocked",
      text: "Usage limit reached",
    });
    expect(statusFor.offline.to).toBe("idle");
  });
});
