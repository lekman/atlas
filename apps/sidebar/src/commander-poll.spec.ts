import { describe, expect, it, spyOn } from "bun:test";

import { CommanderPoll } from "./commander-poll";
import { fakeRuntime, settle } from "./console/tests/probe";
import { coded, commanderDeps, INBOX, record } from "./tests/commander-deps";

describe("CommanderPoll.openIds", () => {
  it("lists the open requests past sending, sorted", () => {
    expect(
      CommanderPoll.openIds({
        b: record({ id: "b" }),
        a: record({ id: "a", state: "queued" }),
        c: record({ id: "c", state: "sending" }),
        d: record({ id: "d", state: "done" }),
      }),
    ).toBe("a,b");
  });
});

describe("CommanderPoll.tick", () => {
  it("takes a newer state from the local server, and skips one with no change", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/commander_requests": () => ({
        items: [
          {
            id: "dash-1",
            state: "dispatched",
            updatedAt: "2026-12-08T09:05:00Z",
          },
          {
            id: "dash-2",
            state: "received",
            summary: "",
            updatedAt: "2026-12-08T09:00:00Z",
          },
        ],
      }),
    });
    const { deps, stored } = commanderDeps(runtime, undefined, {
      "dash-1": record(),
      "dash-2": record({ id: "dash-2" }),
    });
    await CommanderPoll.tick(deps);
    expect(deps.held()["dash-1"]?.state).toBe("dispatched");
    expect(stored).toHaveLength(1);
  });

  it("takes a newer row from the inbox", async () => {
    const { runtime } = fakeRuntime({
      "cloudflare/d1_query": () => ({
        results: [
          {
            id: "dash-1",
            state: "done",
            summary: "Done",
            updated_at: "2026-12-08T09:05:00Z",
          },
        ],
      }),
    });
    const { deps } = commanderDeps(runtime, INBOX, {
      "dash-1": record({ via: "inbox", state: "queued" }),
    });
    await CommanderPoll.tick(deps);
    expect(deps.held()["dash-1"]).toMatchObject({
      state: "done",
      summary: "Done",
    });
  });

  it("waits for the next minute when a source does not answer", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/commander_requests": () => {
        throw coded("server_not_connected");
      },
    });
    const { deps, stored } = commanderDeps(runtime, undefined, {
      "dash-1": record(),
    });
    await CommanderPoll.tick(deps);
    expect(stored).toEqual([]);
  });
});

describe("CommanderPoll.follow", () => {
  it("logs a failure that escapes a tick, with its code only", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    const { runtime } = fakeRuntime();
    const { deps } = commanderDeps(runtime);
    deps.held = () => {
      throw coded("upstream_error", "tasks/42 is private");
    };
    try {
      CommanderPoll.follow(deps);
      await settle();
      expect(warn).toHaveBeenCalledWith(
        "commander: checking open requests failed",
        "upstream_error",
      );
    } finally {
      warn.mockRestore();
    }
  });
});
