import type { ReactNode } from "react";

import type { WorkItem } from "../../sidebar/worklist/model";
import {
  type MissionsView,
  type Range,
  rangeNames,
  type SystemGroup,
} from "../missions";
import { GridView } from "./GridView";
import { SystemGroups } from "./SystemGroups";

/** The range's tasks, the ones the search and filter let through, and how to draw them. */
export interface MissionsTasksProps {
  range: Range;
  view: MissionsView;
  /** How many tasks the range holds before the search and the filter. */
  inRange: number;
  /** The tasks the search and the filter let through. */
  tasks: readonly WorkItem[];
  /** The same tasks by system, for the list view. */
  groups: readonly SystemGroup[];
  /** Whether the list keeps the tasks' own order, as today's order does, instead of grouping them. */
  ordered?: boolean;
  /** What to say when the saved filter holds no task; the range's words when empty. */
  empty?: string;
  /** Systems whose group is folded in the list. */
  folded: ReadonlySet<string>;
  systemName(system: string): string;
  /** Draws one task's row. */
  row(task: WorkItem): ReactNode;
  /** Called with the folded systems after one group folds or opens. */
  onFold?(folded: ReadonlySet<string>): void;
}

/**
 * The Missions tasks: a note on how many are hidden, then the tasks by
 * system or in the grid, or a line saying there is nothing to show.
 */
export function MissionsTasks({
  range,
  view,
  inRange,
  tasks,
  groups,
  ordered = false,
  empty = "",
  folded,
  systemName,
  row,
  onFold,
}: MissionsTasksProps) {
  const hidden = inRange - tasks.length;
  return (
    <>
      {hidden > 0 ? (
        <p className="console-hidden-note">
          {hidden} hidden by the search or the filter
        </p>
      ) : null}
      {tasks.length === 0 ? (
        <p className="console-empty">
          {inRange
            ? "No task matches."
            : empty || `Nothing in ${rangeNames[range].toLowerCase()}.`}
        </p>
      ) : view === "list" && ordered ? (
        <ol className="console-tasks">{tasks.map(row)}</ol>
      ) : view === "list" ? (
        <SystemGroups
          groups={groups}
          folded={folded}
          systemName={systemName}
          row={row}
          onFold={onFold}
        />
      ) : (
        <GridView tasks={tasks} row={row} />
      )}
    </>
  );
}
