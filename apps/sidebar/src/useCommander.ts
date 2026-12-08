import type { Runtime } from "@atlas/runtime";
import {
  latestRequest,
  openRequest,
  type AskAnswer,
  type CommanderRequest,
  type WaitingItem,
  type WorkItem,
} from "@atlas/ui/sidebar";
import { useCallback, useEffect, useMemo, useState } from "react";

import { CommanderActions } from "./commander-actions";
import { CommanderArgs } from "./commander-args";
import {
  type CommanderDeps,
  CommanderInbox,
  type QueuedRecord,
} from "./commander-inbox";
import { CommanderPoll } from "./commander-poll";
import type { InboxConfig } from "./config";
import { useCommanderRecords } from "./useCommanderRecords";

/** An id the local server, the inbox and Commander all use for one request. */
export const requestId = (): string => CommanderArgs.id();

/** A tracker item, as a plan request carries it. */
export interface TrackerItem {
  system: "monday" | "jira" | "github";
  key: string;
  title: string;
  customer: string;
  url?: string | null;
  status?: string | null;
  priority?: string | null;
}

/** The sidebar's Commander requests, and the ways to make one. */
export interface Commander {
  records: Readonly<Record<string, CommanderRequest>>;
  latest: (ref: string | undefined) => CommanderRequest | null;
  open: (ref: string | undefined) => CommanderRequest | null;
  /** Asks Commander about a task: where it stands, or to dispatch it. */
  send: (item: WorkItem, action: "status" | "execute") => Promise<void>;
  /** Asks Commander to plan a task: a details page with a test plan, or a refusal with the reason. */
  plan: (item: WorkItem) => Promise<void>;
  /**
   * Asks Commander to plan a tracker item that has no task yet: it becomes
   * a task with a details page, a test plan and a priority, or is refused
   * with the reason. Its requests are kept under `<system>:<key>`.
   */
  planTracker: (item: TrackerItem) => Promise<void>;
  /**
   * Answers an ask that waits on the operator. Commander hands the answer to
   * the worker that asked, or to the task's owner, and closes the ask. Kept
   * under the task's ref, or `ask:<kind>:<id>`. Resolves true when the
   * answer went out (to the local server or the phone inbox), false when it failed.
   */
  answer: (item: WaitingItem, answer: AskAnswer) => Promise<boolean>;
  /**
   * Leaves a request in the phone inbox for the Mac mini; false when there
   * is no inbox. Done and move go this way from the phone.
   */
  queue: (
    record: QueuedRecord,
    tool: string,
    args: Record<string, unknown>,
    queuedSummary: string,
  ) => Promise<boolean>;
  /**
   * Asks Commander to suggest a value and an effort for every open task
   * that has neither. Kept under the ref `triage`; the answer carries the
   * suggestions. Needs the dashboard host, so not from the phone.
   */
  triage: (count: number) => Promise<void>;
  /** Why the last request could not be sent at all, in words. */
  error: string | null;
  /** Hides the error, from its close button. */
  clearError: () => void;
}

/**
 * Commander requests: sent through the local server, or through the phone
 * inbox where there is no server; followed every minute while one is
 * open; kept for other devices at `board/commander`.
 */
export function useCommander(
  runtime: Runtime,
  inbox: InboxConfig | undefined,
): Commander {
  const { records, update, patch, held } = useCommanderRecords(runtime);
  const [error, setError] = useState<string | null>(null);
  const deps = useMemo<CommanderDeps>(
    () => ({ runtime, inbox, update, patch, setError, held }),
    [runtime, inbox, update, patch, held],
  );
  const queue: Commander["queue"] = useCallback(
    (record, tool, args, queuedSummary) =>
      CommanderInbox.queue(deps, record, tool, args, queuedSummary),
    [deps],
  );

  // While a request is open, ask about it once a minute, and at once when a
  // request opens or settles.
  const openIds = CommanderPoll.openIds(records);
  useEffect(() => {
    if (!openIds) return;
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit logs the failure
    CommanderPoll.tick(deps).catch(() => undefined);
    const timer = setInterval(
      // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit logs the failure
      () => CommanderPoll.tick(deps).catch(() => undefined),
      60000,
    );
    return () => clearInterval(timer);
  }, [openIds, deps]);

  return {
    records,
    latest: (ref) => latestRequest(records, ref),
    open: (ref) => openRequest(records, ref),
    ...CommanderActions.of(deps),
    queue,
    error,
    clearError: () => setError(null),
  };
}
