/**
 * Helpers the Commander specs share: the records a hook would keep, held
 * in a plain variable, and errors the runtime rejects with.
 */
import type { Runtime } from "@atlas/runtime";
import type { CommanderRequest } from "@atlas/ui/sidebar";

import type { CommanderDeps } from "../commander-inbox";
import type { InboxConfig } from "../config";

type Held = Record<string, CommanderRequest>;

/** The phone inbox the specs send to. */
export const INBOX: InboxConfig = {
  server: "cloudflare",
  tool: "d1_query",
  databaseId: "inbox",
};

/** Deps over a plain variable, with every stored copy and every error shown. */
export function commanderDeps(
  runtime: Runtime,
  inbox?: InboxConfig,
  start: Held = {},
): { deps: CommanderDeps; stored: Held[]; errors: Array<string | null> } {
  let held = start;
  const stored: Held[] = [];
  const errors: Array<string | null> = [];
  const deps: CommanderDeps = {
    runtime,
    inbox,
    update: (change, store = true) => {
      held = change(held);
      if (store) stored.push(held);
    },
    patch: (id, part, store = true) =>
      deps.update(
        (h) => (h[id] ? { ...h, [id]: { ...h[id], ...part } } : h),
        store,
      ),
    setError: (error) => errors.push(error),
    held: () => held,
  };
  return { deps, stored, errors };
}

/** An error with a runtime code, as a tool handler throws it. */
export function coded(code: string, message = "refused"): Error {
  return Object.assign(new Error(message), { code });
}

/** One open request, sent at nine. */
export function record(part: Partial<CommanderRequest> = {}): CommanderRequest {
  return {
    id: "dash-1",
    ref: "tasks/42",
    action: "status",
    title: "Depot alerts",
    state: "received",
    summary: "",
    worker: null,
    requestedAt: "2026-12-08T09:00:00Z",
    updatedAt: "2026-12-08T09:00:00Z",
    ...part,
  };
}
