import type { ReactNode } from "react";

import type { WorkItem } from "../../sidebar/worklist/model";
import type { SystemGroup } from "../missions";
import { MissionsListRules } from "./missions-list";

/** The list view's groups and how each task row is drawn. */
export interface SystemGroupsProps {
  groups: readonly SystemGroup[];
  /** Systems whose group is folded. */
  folded: ReadonlySet<string>;
  systemName(system: string): string;
  /** Draws one task's row. */
  row(task: WorkItem): ReactNode;
  /** Called with the folded systems after one group folds or opens. */
  onFold?(folded: ReadonlySet<string>): void;
}

/** The Missions list view: a group per system, each with a heading that folds it. */
export function SystemGroups({
  groups,
  folded,
  systemName,
  row,
  onFold,
}: SystemGroupsProps) {
  return groups.map((group) => {
    const isFolded = folded.has(group.system);
    return (
      <section
        key={group.system}
        className="console-group"
        aria-label={systemName(group.system)}
      >
        <h2 className="console-group-title">
          <button
            type="button"
            className="console-group-toggle"
            aria-expanded={!isFolded}
            onClick={() =>
              onFold?.(MissionsListRules.toggleFold(folded, group.system))
            }
          >
            <span className="console-group-chevron" aria-hidden="true">
              {isFolded ? "▸" : "▾"}
            </span>
            {systemName(group.system)}
          </button>
          <span className="console-group-count">{group.tasks.length}</span>
        </h2>
        {isFolded ? null : (
          <ul className="console-tasks">{group.tasks.map(row)}</ul>
        )}
      </section>
    );
  });
}
