import type { Runtime } from "@atlas/runtime";
import type { PullsDoc, WorkItem } from "@atlas/ui/sidebar";
import { useCallback, useEffect, useRef, useState } from "react";

import { PullsStore } from "./pulls-store";
import { Failure } from "./failure";

const linkedOf = PullsStore.linked;

/** Whether a task has anything to search for pull requests by. */
export const searchable = PullsStore.searchable;

/** The open task's pull requests, and a way to check again now. */
export function usePullRequests(runtime: Runtime, item: WorkItem | null) {
  const [found, setFound] = useState<{
    ref: string;
    doc: PullsDoc;
    copy: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  /** The task whose first search has finished, found or not. */
  const [settled, setSettled] = useState<string | null>(null);
  const ref = item?.ref;
  const linked = item ? linkedOf(item).join(",") : "";

  const load = useCallback(async () => {
    if (!item?.ref) return;
    setBusy(true);
    try {
      const got = await PullsStore.load(runtime, item);
      if (got) setFound({ ref: item.ref, ...got });
    } finally {
      setBusy(false);
      setSettled(item.ref);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: follows the task's ref and linked list.
  }, [runtime, ref, linked]);

  useEffect(() => {
    load().catch((error: unknown) =>
      console.warn("pull requests: the search failed", Failure.code(error)),
    );
  }, [load]);

  const mine = found && found.ref === ref ? found : null;
  return {
    doc: mine?.doc ?? null,
    copy: mine?.copy ?? false,
    busy,
    /** Still searching for the open task's first answer. */
    loading: Boolean(
      item && ref && searchable(item) && settled !== ref && !mine,
    ),
    refresh: load,
  };
}

/**
 * On the Mac, after each live worklist read, keeps today's tasks' pull
 * requests fresh for the phone: each at most every 15 minutes, or at once
 * when its linked list changed, three at a time.
 */
export function usePullsRefresh(
  runtime: Runtime,
  items: readonly WorkItem[] | null,
  liveAt: number | null,
): void {
  const checkedAt = useRef(new Map<string, number>());
  const seen = useRef(new Map<string, string>());
  const busy = useRef(false);
  useEffect(() => {
    if (!items || liveAt === null || busy.current) return;
    const now = Date.now();
    const sig = (t: WorkItem) => linkedOf(t).join(",");
    const due = items
      .filter(
        (t) =>
          t.ref &&
          searchable(t) &&
          !t.done &&
          !t.meeting &&
          t.band === "today" &&
          (now - (checkedAt.current.get(t.ref) ?? 0) > 15 * 60000 ||
            (seen.current.has(t.ref) && seen.current.get(t.ref) !== sig(t))),
      )
      .slice(0, 3);
    if (!due.length) return;
    busy.current = true;
    (async () => {
      try {
        for (const t of due) {
          checkedAt.current.set(t.ref!, Date.now());
          seen.current.set(t.ref!, sig(t));
          await PullsStore.load(runtime, t);
        }
      } finally {
        busy.current = false;
      }
    })().catch((error: unknown) =>
      console.warn("pull requests: the refresh stopped", Failure.code(error)),
    );
    // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per live read.
  }, [runtime, liveAt]);
}
