// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { type MenuItem, movesFor, type Range } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

import { PENDING_NOTE } from "../moves";

/** What a task's menu items do, and the range the task is shown in. */
export interface TaskMenuActions {
  /** The range Missions shows, which decides where a task can move to. */
  range: Range;
  /** Whether Commander still works on a request for this ref. */
  open: (ref: string) => boolean;
  copy: (task: WorkItem) => void;
  done: (task: WorkItem) => void;
  move: (task: WorkItem, to: Range) => void;
  status: (task: WorkItem) => void;
  execute: (task: WorkItem) => void;
}

/**
 * A task's actions menu, and the rules around it: which ranges a task is
 * in and can move to, and the note under the menu when changes wait.
 */
export class TaskMenu {
  /** "Today" for "today": the word a range shows as in a menu. */
  static rangeWord(range: Range): string {
    return `${range[0]!.toUpperCase()}${range.slice(1)}`;
  }

  /** Whether a task comes from the task database, which alone can move it. */
  static fromDatabase(task: WorkItem): boolean {
    return String(task.ref ?? "").startsWith("db:");
  }

  /** The range that shows a task of this band: today, tomorrow, else the backlog. */
  static rangeOf(band: WorkItem["band"] | undefined): Range {
    return band === "tomorrow"
      ? "tomorrow"
      : band === "today"
        ? "today"
        : "backlog";
  }

  /** The menu for an open task: copy, done, moves for a database task, then Status and Execute. */
  static items(task: WorkItem, actions: TaskMenuActions): MenuItem[] {
    if (task.done || !task.ref) return [];
    const open = actions.open(task.ref);
    const busy = { disabled: open, hint: open ? PENDING_NOTE : undefined };
    return [
      { label: "Copy reference", onSelect: () => actions.copy(task) },
      { label: "Done", divider: true, onSelect: () => actions.done(task) },
      ...(TaskMenu.fromDatabase(task)
        ? movesFor(actions.range).map((to) => ({
            label: `Move to ${TaskMenu.rangeWord(to)}`,
            onSelect: () => actions.move(task, to),
          }))
        : []),
      {
        label: "Status",
        divider: true,
        ...busy,
        onSelect: () => actions.status(task),
      },
      { label: "Execute", ...busy, onSelect: () => actions.execute(task) },
    ];
  }

  /** The note under a task's menu: Commander's pending request, or a relay that is not live. */
  static footer(open: boolean, relayLive: boolean): string | undefined {
    if (open) return `${PENDING_NOTE}.`;
    return relayLive
      ? undefined
      : "The relay is not live, so changes wait for the Mac mini.";
  }
}
