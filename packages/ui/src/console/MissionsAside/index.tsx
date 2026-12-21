import type { ReactNode } from "react";

import { SectionHeading } from "../SectionHeading";

/** What Missions draws from while it shows one of the day's other views. */
export interface MissionsAsideProps {
  /** The name of the system the views are narrowed to, or null for all. */
  scopeName: string | null;
  onScope(): void;
  /** What sits under the heading, as on the task list: the day's strip and the pane switch. */
  top: ReactNode;
  /** The view: the meetings, the tickets or the finance pack. */
  children: ReactNode;
}

/**
 * Missions while it shows the meetings, the tickets or the finance pack
 * in place of the task list. The heading, the day's strip and the pane
 * switch stay where they are on the list, so moving between the panes
 * changes only what is under them.
 */
export function MissionsAside({
  scopeName,
  onScope,
  top,
  children,
}: MissionsAsideProps) {
  return (
    <div className="console-missions">
      <SectionHeading title="Missions" scope={scopeName} onScope={onScope} />
      {top}
      <div className="console-radar-panel">{children}</div>
    </div>
  );
}
