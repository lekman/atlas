import { describe, expect, it } from "bun:test";

import { Integrations } from "./integrations";

const none = { data: null, error: null };

describe("Integrations", () => {
  it("lists the task database, Jira, the calendars and the host statistics", () => {
    const list = Integrations.of({
      worklist: { items: [], syncedAt: "2026-10-19T08:00:00Z" },
      jiraSynced: "2026-10-19T07:00:00Z",
      eventsSynced: undefined,
      hosts: {
        data: {
          hosts: [
            {
              clientId: "home",
              host: "mac-mini",
              lastSeen: "2026-10-19T07:58:00Z",
            },
            {
              clientId: "home",
              host: "macbook",
              lastSeen: "2026-10-19T07:59:00Z",
            },
            { clientId: "home", host: "spare" },
          ],
        },
        error: null,
      },
    });
    expect(list).toEqual([
      {
        id: "tasks",
        name: "Task database",
        syncedAt: "2026-10-19T08:00:00Z",
        error: null,
      },
      { id: "jira", name: "Jira", syncedAt: "2026-10-19T07:00:00Z" },
      { id: "calendar", name: "Calendars", syncedAt: null },
      {
        id: "hosts",
        name: "Host statistics",
        syncedAt: "2026-10-19T07:59:00Z",
        error: null,
      },
    ]);
  });

  it("says why the task database or the hosts failed, and nothing for a warning", () => {
    const list = Integrations.of({
      worklist: { items: [], database: { ok: false } },
      jiraSynced: null,
      eventsSynced: null,
      hosts: {
        data: null,
        error: { text: "The host refused it", tone: "err" },
      },
    });
    expect(list[0]?.error).toBe("The task database did not answer");
    expect(list[3]).toMatchObject({
      syncedAt: null,
      error: "The host refused it",
    });
    const warned = Integrations.of({
      worklist: null,
      jiraSynced: null,
      eventsSynced: null,
      hosts: { ...none, error: { text: "Slow", tone: "warn" } },
    });
    expect(warned[0]).toMatchObject({ syncedAt: null, error: null });
    expect(warned[3]?.error).toBeNull();
  });
});
