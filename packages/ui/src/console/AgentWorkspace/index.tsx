import { type ReactNode, useId } from "react";

import { type AgentView, AgentViews } from "../agent-view";
import { SegmentedSwitch } from "../SegmentedSwitch";

/** What the open agent's page holds. */
export interface AgentWorkspaceProps {
  /** The agent's name, the page's heading. */
  name: string;
  /** The view in the main column. */
  view: AgentView;
  /** Called with the view the reader picks. */
  onView(view: AgentView): void;
  /** The Session view: the live terminal and its input line. */
  session: ReactNode;
  /** The Plan view: what it is doing, what it hands the reader, its tasks. */
  plan: ReactNode;
  /** The metadata column: facts, the live view and the conversation. */
  aside: ReactNode;
}

/**
 * One agent open beside the list. The main column starts with the Session
 * and Plan switch and shows the view picked; the metadata sits in a column
 * of its own on the right, or under the view on a narrow pane, so the
 * terminal gets the width. Hairline rules and corner marks frame the parts
 * in place of full boxes, as on the Star Map's HUD.
 */
export function AgentWorkspace({
  name,
  view,
  onView,
  session,
  plan,
  aside,
}: AgentWorkspaceProps) {
  const id = useId();
  return (
    <article
      className="console-detail console-agent-workspace"
      aria-labelledby={`${id}-title`}
    >
      <header className="console-detail-head">
        <h2 id={`${id}-title`}>{name}</h2>
      </header>
      <div className="console-agent-layout">
        <div className="console-agent-main">
          <SegmentedSwitch
            label="View"
            options={AgentViews.options}
            value={view}
            onChange={onView}
          />
          {/* Both views stay mounted, so a line typed in one survives a look at the other. */}
          <div
            className="console-agent-view"
            data-view="session"
            hidden={view !== "session"}
          >
            {session}
          </div>
          <div
            className="console-agent-view"
            data-view="plan"
            hidden={view !== "plan"}
          >
            {plan}
          </div>
        </div>
        <aside className="console-agent-aside" aria-label={`About ${name}`}>
          {aside}
        </aside>
      </div>
    </article>
  );
}
