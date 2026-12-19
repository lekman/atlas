// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { ReactNode } from "react";

import type { WorkItem } from "../../sidebar/worklist/model";
import { byQuadrant, gridCells } from "../missions";

/** The tasks for the grid and how each task row is drawn. */
export interface GridViewProps {
  tasks: readonly WorkItem[];
  /** Draws one task's row. */
  row(task: WorkItem): ReactNode;
}

/** The Missions grid view: the four Covey quadrants, then the ungraded tasks. */
export function GridView({ tasks, row }: GridViewProps) {
  const { cells, ungraded } = byQuadrant(tasks);
  return (
    <>
      <div className="console-grid">
        {gridCells.map((cell) => (
          <section
            key={cell.key}
            className="console-cell"
            data-quadrant={cell.short}
            aria-label={`${cell.short}, ${cell.name}`}
          >
            <h2 className="console-group-title">
              <span className="console-grade">{cell.short}</span> {cell.name}
              <span className="console-group-count">
                {cells[cell.key]!.length}
              </span>
            </h2>
            <ul className="console-tasks">{cells[cell.key]!.map(row)}</ul>
          </section>
        ))}
      </div>
      {ungraded.length ? (
        <section className="console-group" aria-label="Ungraded">
          <h2 className="console-group-title">
            Ungraded{" "}
            <span className="console-group-count">{ungraded.length}</span>
          </h2>
          <ul className="console-tasks">{ungraded.map(row)}</ul>
        </section>
      ) : null}
    </>
  );
}
