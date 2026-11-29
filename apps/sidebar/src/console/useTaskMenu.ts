import type { Range, RelayState } from "@atlas/ui/console";
import { referenceText, type WorkItem } from "@atlas/ui/sidebar";
import { useState } from "react";

import type { Commander } from "../useCommander";
import { copyText, type TaskActions } from "../useTaskActions";
import { TaskMenu } from "./task-menu";

/**
 * Every task's actions menu, in Missions and under an agent, and the note
 * Missions shows when copying a reference failed.
 */
export function useTaskMenu(
  commander: Commander,
  actions: TaskActions,
  relay: RelayState,
  range: Range,
) {
  const [note, setNote] = useState<string | null>(null);
  const copyReference = async (t: WorkItem) => {
    const text = referenceText(t.title, t.key);
    // A copy that works says nothing; only a failed one needs the reader.
    setNote(
      (await copyText(text))
        ? null
        : "Could not copy to the clipboard in this view.",
    );
  };
  return {
    note,
    setNote,
    copyReference,
    /** The menu for a task. */
    actionsFor: (t: WorkItem) =>
      TaskMenu.items(t, {
        range,
        open: (ref) => Boolean(commander.open(ref)),
        copy: (task) => void copyReference(task),
        done: (task) => void actions.act(task, "task_done"),
        move: (task, to) => void actions.act(task, "task_move", { to }),
        status: (task) => void commander.send(task, "status"),
        execute: (task) => void commander.send(task, "execute"),
      }),
    /** The note under a task's menu. */
    footerFor: (t: WorkItem) =>
      TaskMenu.footer(Boolean(commander.open(t.ref)), relay.kind === "live"),
  };
}
