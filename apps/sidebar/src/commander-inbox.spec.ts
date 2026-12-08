import { describe, expect, it } from "bun:test";

import { CommanderFailures } from "./commander-failures";
import { CommanderInbox } from "./commander-inbox";
import { fakeRuntime } from "./console/tests/probe";
import { coded, commanderDeps, INBOX } from "./tests/commander-deps";

const record = {
  id: "dash-1",
  ref: "tasks/42",
  action: "done" as const,
  title: "Depot alerts",
};

describe("CommanderInbox.rows", () => {
  it("reads rows from either shape of answer, and none from anything else", () => {
    const rows = [{ id: "dash-1" }];
    expect(CommanderInbox.rows([{ results: rows }])).toEqual(rows);
    expect(CommanderInbox.rows({ result: [{ results: rows }] })).toEqual(rows);
    expect(CommanderInbox.rows({ results: rows })).toEqual(rows);
    expect(CommanderInbox.rows(null)).toEqual([]);
  });
});

describe("CommanderInbox.queue", () => {
  it("fails the record when there is no inbox", async () => {
    const { runtime } = fakeRuntime();
    const { deps } = commanderDeps(runtime);
    expect(
      await CommanderInbox.queue(deps, record, "task_done", {}, "Queued"),
    ).toBe(true);
    expect(deps.held()["dash-1"]).toMatchObject({
      state: "failed",
      via: "inbox",
      summary: CommanderFailures.NO_ROUTE,
    });
  });

  it("inserts the request and marks it queued", async () => {
    const { runtime, fake } = fakeRuntime({
      "cloudflare/d1_query": () => ({ results: [] }),
    });
    const { deps } = commanderDeps(runtime, INBOX);
    await CommanderInbox.queue(
      deps,
      record,
      "task_done",
      { ref: "tasks/42" },
      "Queued",
    );
    expect(deps.held()["dash-1"]).toMatchObject({
      state: "queued",
      summary: "Queued",
    });
    const sent = fake.calls[0]?.args as {
      database_id: string;
      params: unknown[];
    };
    expect(sent.database_id).toBe("inbox");
    expect(sent.params.slice(0, 6)).toEqual([
      "dash-1",
      "task_done",
      '{"ref":"tasks/42"}',
      "tasks/42",
      "done",
      "Depot alerts",
    ]);
  });

  it("fails the record with the reason when the insert fails", async () => {
    const { runtime } = fakeRuntime({
      "cloudflare/d1_query": () => {
        throw coded("not_granted");
      },
    });
    const { deps } = commanderDeps(runtime, INBOX);
    await CommanderInbox.queue(deps, record, "task_done", {}, "Queued");
    expect(deps.held()["dash-1"]).toMatchObject({
      state: "failed",
      summary: CommanderFailures.queued({ code: "not_granted" }),
    });
  });
});
