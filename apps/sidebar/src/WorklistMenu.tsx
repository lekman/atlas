import {
  ActionMenu,
  isWaiting,
  quadrantOf,
  trimPlan,
  whenOf,
  type MenuAction,
  type WorkItem,
} from "@atlas/ui/sidebar";

import { dayKey } from "./day";
import type { SidebarState } from "./useSidebar";
import { foldAll } from "./worklist";

/**
 * The planning actions for the client in focus: trim today to one day's
 * work, and triage the ungraded tasks.
 */
function planActions(
  s: SidebarState,
  items: readonly WorkItem[],
): MenuAction[] {
  const open = items.filter(
    (t) => !t.meeting && !t.done && s.inFocus(t.customer),
  );
  const trim = trimPlan(
    open.filter((t) => whenOf(t, dayKey(s.now)) === "today"),
  );
  const ungraded = open.filter(
    (t) => quadrantOf(t) === "unsized" && String(t.ref).startsWith("db:"),
  );
  const triage = s.triageFor(ungraded);
  return [
    {
      label: `Trim today to one day (${trim.length})`,
      hint: "Keeps Q1 and the highest Q2 that fits 8h; moves today's other graded tasks to the backlog. Ungraded tasks stay.",
      disabled: !trim.length || s.planning.busy,
      onSelect: () => s.planning.moveMany(trim, "backlog"),
    },
    {
      ...triage,
      label: triage.label.replace(/^Triage (\d+)/, "Triage $1 ungraded"),
      disabled: !ungraded.length,
    },
  ];
}

/**
 * The worklist's menu: show or hide done and approved tasks, fold to
 * clients or expand all, and the planning actions.
 */
export function WorklistMenu({
  s,
  items,
}: {
  s: SidebarState;
  items: readonly WorkItem[];
}) {
  const { showDone, showWaiting, inFocus } = s;
  const done = items.filter((t) => !t.meeting && t.done && inFocus(t.customer));
  const waiting = items.filter(
    (t) => !t.meeting && !t.done && inFocus(t.customer) && isWaiting(t),
  );
  return (
    <ActionMenu
      what="the worklist"
      actions={[
        {
          label: `${showDone ? "Hide" : "Show"} done (${done.length})`,
          onSelect: s.toggleDone,
        },
        {
          label: `${showWaiting ? "Hide" : "Show"} approved and merged (${waiting.length})`,
          hint: "Pull requests waiting for a merge or a release",
          onSelect: s.toggleWaiting,
        },
        {
          label: "Collapse to clients",
          hint: "In every view: each client closed; in Backlog, quadrants stay open",
          onSelect: () => s.fold(foldAll(s.workFolded, s.clientKeys, true)),
        },
        ...planActions(s, items),
        {
          label: "Expand all",
          onSelect: () => s.fold(foldAll(s.workFolded, s.clientKeys, false)),
        },
      ]}
    />
  );
}
