import type { WaitingItem } from "@atlas/ui/sidebar";
import { useCallback, useRef, useState } from "react";

import type { Commander } from "../useCommander";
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
  /** Completes the ask's task today. An ask that is not a task, or a second Done while one runs, does nothing. */
  done(item: WaitingItem): Promise<void>;
}

/**
 * Done on an ask: completes its task in the task database today, through
 * the same path as Done on a task. From the phone it queues for the Mac
 * mini, which applies it within a minute; if the queue write fails, the
 * ask shows again with the reason. One Done runs at a time.
 */
export function useAskDone(
  actions: TaskActions,
  commander: Pick<Commander, "records">,
): AskDoneState {
  const [sent, setSent] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const done = useCallback(
    async (item: WaitingItem) => {
      const task = AskDone.task(item);
      if (!task?.ref || running.current) return;
      running.current = true;
      const ref = task.ref;
      const at = new Date().toISOString();
      setPending(ref);
      setError(null);
      try {
        const failed = await actions.save(task, "task_done");
        if (failed) setError(failed);
        else setSent((prev) => new Map([...prev, [ref, at]]));
      } finally {
        running.current = false;
        setPending(null);
      }
    },
    [actions],
  );
  const settled = AskDone.settled(sent, Object.values(commander.records));
  return {
    finished: settled.hidden,
    pending,
    error: error ?? settled.failure,
    done,
  };
}
