import { describe, expect, it } from "bun:test";
import { Runtime } from "@atlas/runtime";
import type { WaitingItem } from "@atlas/ui/sidebar";

import { CommanderActions } from "./commander-actions";
import { fakeRuntime } from "./console/tests/probe";
import { commanderDeps, record } from "./tests/commander-deps";
import { WaitingRefresh } from "./waiting-refresh";

const task = { ref: "tasks/42", title: "Depot alerts", customer: "halcyon" };
const ask: WaitingItem = { kind: "task", ref: "tasks/42", ask: "Ship it?" };

describe("CommanderActions", () => {
  it("sends nothing for a task without a ref", async () => {
    const { runtime, fake } = fakeRuntime();
    const actions = CommanderActions.of(commanderDeps(runtime).deps);
    await actions.send(
      { title: "Depot alerts", customer: "halcyon" },
      "status",
    );
    await actions.plan({ title: "Depot alerts", customer: "halcyon" });
    expect(fake.calls).toEqual([]);
  });

  it("calls each tool with its arguments", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/commander_send": () => ({}),
      "host:dashboard/commander_plan": () => ({}),
      "host:dashboard/commander_triage": () => ({}),
      "host:dashboard/commander_intention": () => ({}),
    });
    const actions = CommanderActions.of(commanderDeps(runtime).deps);
    await actions.send(task, "execute");
    await actions.plan(task);
    await actions.planTracker({
      system: "jira",
      key: "HAL-7",
      title: "Depot alerts",
      customer: "halcyon",
    });
    await actions.triage(2);
    await actions.intention("2026-12-21");
    expect(fake.calls.map((c) => c.tool)).toEqual([
      "commander_send",
      "commander_plan",
      "commander_plan",
      "commander_triage",
      "commander_intention",
    ]);
    expect(fake.calls[4]?.args).toMatchObject({ day: "2026-12-21" });
    expect(fake.calls[2]?.args).toMatchObject({ system: "jira", key: "HAL-7" });
  });

  it("refuses triage where there is no local server", async () => {
    const { deps, errors } = commanderDeps(new Runtime(null));
    await CommanderActions.of(deps).triage(1);
    expect(errors[0]).toContain("Triage works in the Claude desktop app");
    expect(deps.held()).toEqual({});
  });

  it("fails the intention on its own record where there is no local server, and queues nothing", async () => {
    const { deps, errors } = commanderDeps(new Runtime(null));
    await CommanderActions.of(deps).intention("2026-12-21");
    expect(errors.filter(Boolean)).toEqual([]);
    expect(Object.values(deps.held())).toMatchObject([
      {
        ref: "intention:2026-12-21",
        state: "failed",
        summary: "This needs the dashboard host on your Mac.",
      },
    ]);
  });

  it("says whether an answer went out", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/commander_answer": () => ({}),
    });
    expect(
      await CommanderActions.of(commanderDeps(runtime).deps).answer(ask, {
        choice: "Yes, once",
      }),
    ).toBe(true);
    const refused = fakeRuntime();
    expect(
      await CommanderActions.of(commanderDeps(refused.runtime).deps).answer(
        ask,
        { choice: "Yes, once" },
      ),
    ).toBe(false);
  });

  it("asks Waiting on you to read again after an answer goes out, not after a refusal", async () => {
    let reads = 0;
    const stop = WaitingRefresh.subscribe(() => reads++);
    const { runtime } = fakeRuntime({
      "host:dashboard/commander_answer": () => ({}),
    });
    await CommanderActions.of(commanderDeps(runtime).deps).answer(ask, {
      choice: "Yes, once",
    });
    await CommanderActions.of(commanderDeps(fakeRuntime().runtime).deps).answer(
      ask,
      { choice: "Yes, once" },
    );
    stop();
    expect(reads).toBe(1);
  });

  it("answers nothing for an ask with no key", async () => {
    const { runtime } = fakeRuntime();
    const actions = CommanderActions.of(commanderDeps(runtime).deps);
    expect(await actions.answer({ kind: "question" }, { text: "No" })).toBe(
      false,
    );
  });

  it("reports its own answer's outcome, not a newer request's for the same ask", async () => {
    const { runtime } = fakeRuntime();
    const newer = record({
      id: "dash-newer",
      action: "answer",
      state: "received",
      requestedAt: "2999-01-01T00:00:00Z",
    });
    const { deps } = commanderDeps(runtime, undefined, { "dash-newer": newer });
    expect(
      await CommanderActions.of(deps).answer(ask, { choice: "Yes, once" }),
    ).toBe(false);
  });
});
