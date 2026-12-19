// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import {
  ActionMenu,
  type MenuAction,
  movable,
  type WorkItem,
  whenOf,
} from "@atlas/ui/sidebar";

import { dayKey } from "./day";
import type { SidebarState } from "./useSidebar";

/**
 * A quadrant's menu in the backlog: plan Q1's later tasks for today, triage
 * the ungraded ones, and move today's or tomorrow's tasks to the backlog.
 */
export function QuadrantMenu({
  s,
  q,
  rows,
}: {
  s: SidebarState;
  /** The quadrant's key, such as `Q1-do-now`, or `unsized`. */
  q: string;
  rows: readonly WorkItem[];
}) {
  const { planning } = s;
  const today = dayKey(s.now);
  const todays = rows.filter((t) => whenOf(t, today) === "today" && movable(t));
  const tomorrows = rows.filter(
    (t) => whenOf(t, today) === "tomorrow" && movable(t),
  );
  const later = rows.filter((t) => whenOf(t, today) !== "today" && movable(t));
  const ungraded = rows.filter((t) => String(t.ref).startsWith("db:"));
  const actions: MenuAction[] = [
    ...(q === "Q1-do-now"
      ? [
          {
            label: `Plan ${later.length} for today`,
            disabled: !later.length || planning.busy,
            onSelect: () =>
              planning.moveMany(
                later.map((t) => t.ref!),
                "today",
              ),
          },
        ]
      : []),
    ...(q === "unsized"
      ? [{ ...s.triageFor(ungraded), disabled: !ungraded.length }]
      : []),
    {
      label: `Move ${todays.length} from today to the backlog`,
      disabled: !todays.length || planning.busy,
      onSelect: () =>
        planning.moveMany(
          todays.map((t) => t.ref!),
          "backlog",
        ),
    },
    {
      label: `Move ${tomorrows.length} from tomorrow to the backlog`,
      disabled: !tomorrows.length || planning.busy,
      onSelect: () =>
        planning.moveMany(
          tomorrows.map((t) => t.ref!),
          "backlog",
        ),
    },
  ];
  return (
    <ActionMenu
      what={q === "unsized" ? "Ungraded" : q.slice(0, 2)}
      footer={
        s.runtime.present
          ? undefined
          : "Moves made here are queued and applied on the Mac mini within a minute."
      }
      actions={actions}
    />
  );
}
