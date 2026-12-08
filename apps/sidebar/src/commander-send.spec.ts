import { describe, expect, it } from "bun:test";
import { Runtime } from "@atlas/runtime";

import { CommanderSend } from "./commander-send";
import { fakeRuntime } from "./console/tests/probe";
import { coded, commanderDeps, INBOX } from "./tests/commander-deps";

const subject = { ref: "tasks/42", title: "Depot alerts" };
const args = (id: string) => ({ id });

describe("CommanderSend.request", () => {
  it("takes the local server's answer into the record", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/commander_plan": () => ({
        request: { state: "forwarded", summary: "With Commander" },
      }),
    });
    const { deps, errors } = commanderDeps(runtime);
    await CommanderSend.request(deps, subject, "plan", "commander_plan", args);
    const [held] = Object.values(deps.held());
    expect(held).toMatchObject({
      ref: "tasks/42",
      action: "plan",
      state: "forwarded",
      summary: "With Commander",
    });
    expect(errors).toEqual([null]);
  });

  it("queues in the inbox where there is no local server", async () => {
    const { deps } = commanderDeps(new Runtime(null));
    await CommanderSend.request(deps, subject, "plan", "commander_plan", args);
    const [held] = Object.values(deps.held());
    expect(held).toMatchObject({ via: "inbox", state: "failed" });
  });

  it("queues in the inbox when the local server is not connected", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/commander_plan": () => {
        throw coded("server_not_connected");
      },
      "cloudflare/d1_query": () => ({ results: [] }),
    });
    const { deps } = commanderDeps(runtime, INBOX);
    await CommanderSend.request(deps, subject, "plan", "commander_plan", args);
    expect(Object.values(deps.held())[0]).toMatchObject({
      via: "inbox",
      state: "queued",
    });
    expect(fake.calls.map((c) => c.tool)).toEqual([
      "commander_plan",
      "d1_query",
    ]);
  });

  it("drops the record and shows an error when the page may not send", async () => {
    const { runtime } = fakeRuntime();
    const { deps, errors } = commanderDeps(runtime);
    await CommanderSend.request(deps, subject, "plan", "commander_plan", args);
    expect(deps.held()).toEqual({});
    expect(errors[1]).toContain("aren't switched on for this page yet");
  });

  it("keeps a failed answer's record, so the form says why", async () => {
    const { runtime } = fakeRuntime();
    const { deps } = commanderDeps(runtime);
    await CommanderSend.request(
      deps,
      { ...subject, answer: { choice: "Yes, once" } },
      "answer",
      "commander_answer",
      args,
    );
    expect(Object.values(deps.held())[0]).toMatchObject({
      state: "failed",
      answer: { choice: "Yes, once" },
    });
  });
});
