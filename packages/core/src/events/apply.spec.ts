import { describe, expect, it } from "bun:test";

import { Dataset } from "../model";
import { applyEvent, EventApplication, planLaunch } from "./apply";
import type { BackupSignalEvent } from "./backup-signal";
import type { LaunchEvent } from "./atlas-event";

const governed = {
  classification: "internal",
  boundary: "home-server",
} as const;

const agent = {
  groupId: "halcyon-crew",
  accountId: "claude-work",
  host: "Mac mini",
  reach: "local",
  status: "running",
  workingOn: [],
  note: "",
  ...governed,
} as const;

const dataset = Dataset.parse({
  clients: [{ id: "halcyon", name: "Halcyon Labs", ...governed }],
  accounts: [{ id: "claude-work", label: "Claude · work", runtime: "claude" }],
  groups: [
    {
      id: "halcyon-crew",
      clientId: "halcyon",
      name: "Halcyon crew",
      ...governed,
    },
  ],
  agents: [{ id: "builder", name: "Builder", ...agent }],
  requirements: [],
  workstreams: [],
  items: [],
  questions: [],
  decisions: [],
});

const launch = {
  type: "agent-launched",
  agentId: "builder-checks",
  parentId: "builder",
  name: "Builder checks",
  text: "Checking the retries",
} satisfies LaunchEvent;

describe("EventApplication", () => {
  it("launches a vessel beside its parent, and takes it back", () => {
    const launched = EventApplication.apply(dataset, launch);
    expect(launched.agents.at(-1)).toMatchObject({
      id: "builder-checks",
      parentId: "builder",
      reach: "none",
    });
    const back = EventApplication.apply(launched, {
      type: "agent-returned",
      agentId: "builder-checks",
      text: "Done",
    });
    expect(back.agents.map((one) => one.id)).toEqual(["builder"]);
  });

  it("says why a launch is refused", () => {
    expect(
      EventApplication.planLaunch(dataset, { ...launch, parentId: "nobody" }),
    ).toEqual({ refusal: { reason: "missing", message: "no agent nobody" } });
  });

  it("changes nothing for a signal, such as a failing backup", () => {
    const signal = {
      type: "signal",
      source: "atlas",
      key: "atlas:backup:2026-11-09T12:00:00.000Z",
      kind: "backup",
      event: "failing",
      client: null,
      recordIds: [],
      at: "2026-11-09T12:00:00.000Z",
      text: "The Mac mini's backup is failing. Check its status file.",
    } satisfies BackupSignalEvent;
    expect(EventApplication.apply(dataset, signal)).toBe(dataset);
  });

  it("keeps the names callers already use", () => {
    expect(applyEvent).toBe(EventApplication.apply);
    expect(planLaunch).toBe(EventApplication.planLaunch);
  });
});
