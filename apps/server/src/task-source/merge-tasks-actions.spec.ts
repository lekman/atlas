/**
 * An agent works on the items it acts on through the task tools, from the
 * task database's rows to the merged dataset. Every name is invented.
 */

import { describe, expect, test } from "bun:test";
import { type Agent, type Dataset, findBrokenReferences } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { mergeTasks } from "./merge-tasks";
import { onlyClients } from "./only-clients";
import { mapTaskRows } from "./rows/map-task-rows";
import { RecentActions } from "./rows/recent-actions";
import type { ActionRow } from "./rows/types";
import { itemRow, taskRows } from "./test/invented-rows";

const now = new Date("2026-10-24T12:00:00Z");
const since = RecentActions.since(now);

// A docked agent, as the session reader makes one for the session "Harbour Watch".
const tracking = sampleDataset.agents.find((a) => a.id === "tracking") as Agent;
const base: Dataset = {
  ...sampleDataset,
  agents: [
    ...sampleDataset.agents,
    { ...tracking, id: "session-harbour-watch", name: "Harbour Watch" },
  ],
};

const items = [
  itemRow({ claim_by: "tracking", claim_at: "2026-10-24T09:00:00Z" }),
  itemRow({ id: "rate-limits" }),
  itemRow({ id: "retention-draft", state: "review" }),
  itemRow({ id: "customs-forms", state: "done", done_on: "2026-10-24" }),
];

/** The working order of each agent, after a read with these actions. */
function workingOn(actions: ActionRow[]) {
  const records = mapTaskRows(taskRows({ items, actions }), since);
  const merged = mergeTasks(base, records);
  expect(findBrokenReferences(merged.dataset)).toEqual([]);
  return (id: string) =>
    merged.dataset.agents.find((agent) => agent.id === id)?.workingOn;
}

const log = (item: string, by: string, at: string): ActionRow => ({
  item_id: item,
  by,
  at,
});

describe("working on what an agent acts on", () => {
  test("an agent that only logged against an item works on it", () => {
    const of = workingOn([
      log("rate-limits", "policy-writer", "2026-10-24T11:40:00Z"),
    ]);
    expect(of("policy-writer")).toEqual(["rate-limits"]);
  });

  test("a claim still comes first; then acted items, most recent first", () => {
    const of = workingOn([
      log("retention-draft", "tracking", "2026-10-24T11:00:00Z"),
      log("rate-limits", "tracking", "2026-10-24T11:50:00Z"),
      log("webhooks", "tracking", "2026-10-24T11:55:00Z"),
    ]);
    expect(of("tracking")).toEqual([
      "webhooks",
      "rate-limits",
      "retention-draft",
    ]);
  });

  test("a log entry older than the window does not count", () => {
    const of = workingOn([
      log("rate-limits", "policy-writer", "2026-10-24T09:59:00Z"),
    ]);
    expect(of("policy-writer")).toEqual([]);
  });

  test("a done item does not count", () => {
    const of = workingOn([
      log("customs-forms", "policy-writer", "2026-10-24T11:40:00Z"),
    ]);
    expect(of("policy-writer")).toEqual([]);
  });

  test("a session name maps to its agent: docked by name, or a second session by prefix", () => {
    const of = workingOn([
      log("rate-limits", "harbour-watch", "2026-10-24T11:40:00Z"),
      log("retention-draft", "policy-writer-2", "2026-10-24T11:30:00Z"),
    ]);
    expect(of("session-harbour-watch")).toEqual(["rate-limits"]);
    expect(of("policy-writer")).toEqual(["retention-draft"]);
  });

  test("an author that names no agent is passed over, and is not an unknown claimer", () => {
    const records = mapTaskRows(
      taskRows({
        items,
        actions: [log("rate-limits", "night-shift", "2026-10-24T11:40:00Z")],
      }),
      since,
    );
    expect(mergeTasks(base, records).unknownClaimers.count).toBe(0);
  });

  test("a scoped source keeps the actions on the items it keeps", async () => {
    const records = mapTaskRows(
      taskRows({
        items,
        actions: [log("rate-limits", "tracking", "2026-10-24T11:40:00Z")],
      }),
      since,
    );
    const scoped = onlyClients({ read: async () => records }, ["halcyon"]);
    expect((await scoped.read()).acted).toEqual([]);
  });
});
