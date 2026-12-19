import { openTaskDetails, type Host } from "@atlas/runtime";
import type { WaitingItem, WorkItem } from "@atlas/ui/sidebar";
import { useState } from "react";

import { Failure } from "./failure";

/** What opens over the sidebar: a task's details, an ask, the settings or Triage. */
export interface Overlays {
  /** The task whose details are open: the worklist's current copy of it when it has one. */
  openItem: WorkItem | null;
  /** Opens a task's details: in an editor tab when the host can open one, here otherwise. */
  openDetails: (t: WorkItem) => void;
  /** Closes the task's details. */
  closeDetails: () => void;
  /** A Commander ask with no task to open, while its answer view is open. */
  asking: WaitingItem | null;
  /** Opens an ask's answer view, or closes it with null or a function of the open one. */
  setAsking: (
    next:
      | WaitingItem
      | null
      | ((open: WaitingItem | null) => WaitingItem | null),
  ) => void;
  /** Whether the settings are open. */
  settingsOpen: boolean;
  /** Opens or closes the settings. */
  setSettingsOpen: (open: boolean) => void;
  /** The ungraded tasks Triage was opened with, while it is open. */
  triage: readonly WorkItem[] | null;
  /** Opens Triage with these tasks, or closes it with null. */
  setTriage: (rows: readonly WorkItem[] | null) => void;
}

/**
 * The views that open over the sidebar, one state each. `items` are the
 * worklist's tasks, so open details follow the task's latest copy.
 */
export function useOverlays(
  host: Host | null,
  items: readonly WorkItem[] | null,
): Overlays {
  const [opened, setOpened] = useState<WorkItem | null>(null);
  const [asking, setAsking] = useState<WaitingItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [triage, setTriage] = useState<readonly WorkItem[] | null>(null);
  return {
    openItem: opened
      ? (items?.find((t) => t.ref && t.ref === opened.ref) ?? opened)
      : null,
    openDetails: (t) => {
      // A host that refuses still opens the details here; the warning says why the tab did not open.
      openTaskDetails(host, t.ref, () => setOpened(t))
        .then((opened) => {
          if (opened.where === "here" && opened.error)
            console.warn(
              "details: the editor tab did not open, so the details open here",
              Failure.code(opened.error),
            );
        })
        .catch((error: unknown) =>
          console.warn(
            "details: the details did not open",
            Failure.code(error),
          ),
        );
    },
    closeDetails: () => setOpened(null),
    asking,
    setAsking,
    settingsOpen,
    setSettingsOpen,
    triage,
    setTriage,
  };
}
