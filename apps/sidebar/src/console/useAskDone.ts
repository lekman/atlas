import type { WaitingItem } from "@atlas/ui/sidebar";
import { useCallback, useState } from "react";

import type { TaskActions } from "../useTaskActions";
import { AskDone } from "./ask-done";

/** Marking an ask done from Beam or Radar, and what came of it. */
export interface AskDoneState {
  /** The refs of the tasks marked done here, so their asks leave the list at once. */
  finished: ReadonlySet<string>;
  /** The ref of the task being completed now, or null. */
  pending: string | null;
  /** Why the last Done failed, in words, or null. */
  error: string | null;
  /** Completes the ask's task today. An ask that is not a task does nothing. */
  done(item: WaitingItem): Promise<void>;
}

/**
 * Done on an ask: completes its task in the task database today, through
 * the same path as Done on a task. From the phone it queues for the Mac
 * mini, which applies it within a minute.
 */
export function useAskDone(actions: TaskActions): AskDoneState {
  const [finished, setFinished] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const done = useCallback(
    async (item: WaitingItem) => {
      const task = AskDone.task(item);
      if (!task?.ref) return;
      const ref = task.ref;
      setPending(ref);
      setError(null);
      try {
        const failed = await actions.save(task, "task_done");
        if (failed) setError(failed);
        else setFinished((prev) => new Set([...prev, ref]));
      } finally {
        setPending(null);
      }
    },
    [actions],
  );
  return { finished, pending, error, done };
}
