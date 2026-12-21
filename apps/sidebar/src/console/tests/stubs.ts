/**
 * Stand-ins for the hooks the console's hooks are given: a Commander, task
 * actions and a worklist, each recording what it was asked to do.
 */
import type {
  CommanderRequest,
  WorkItem,
  WorklistDoc,
} from "@atlas/ui/sidebar";

import type { Commander } from "../../useCommander";
import type { TaskActions } from "../../useTaskActions";
import type { Worklist } from "../../useWorklist";

/** A Commander that answers from `requests` by ref and records each request it is sent. */
export function stubCommander(
  requests: Record<string, CommanderRequest> = {},
  more: Partial<Commander> = {},
): Commander & { sent: string[] } {
  const sent: string[] = [];
  return {
    sent,
    records: requests,
    latest: (ref) => (ref ? (requests[ref] ?? null) : null),
    open: () => null,
    send: async (item, action) => void sent.push(`${action} ${item.ref}`),
    plan: async (item) => void sent.push(`plan ${item.ref}`),
    planTracker: async (item) =>
      void sent.push(`plan ${item.system}:${item.key}`),
    answer: async (item) => {
      sent.push(`answer ${item.id}`);
      return true;
    },
    queue: async () => false,
    triage: async (count) => void sent.push(`triage ${count}`),
    intention: async (day) => void sent.push(`intention ${day}`),
    error: null,
    clearError: () => undefined,
    ...more,
  };
}

/** Task actions that record each change. */
export function stubActions(): TaskActions & { did: string[] } {
  const did: string[] = [];
  return {
    did,
    act: async (item, tool, extra) => {
      did.push([tool, item.ref, extra?.to].filter(Boolean).join(" "));
      return null;
    },
    save: async (item, tool) => {
      did.push(`${tool} ${item.ref}`);
      return null;
    },
    busyRef: null,
    error: null,
    clearError: () => undefined,
  };
}

/** A worklist holding `items`, recording each list an action applies. */
export function stubWorklist(
  items: WorkItem[],
): Worklist & { applied: WorklistDoc[] } {
  const applied: WorklistDoc[] = [];
  return {
    applied,
    doc: { items, syncedAt: "2026-10-19T08:00:00Z" },
    liveAt: null,
    error: null,
    pending: false,
    apply: (doc) => void applied.push(doc),
  };
}
