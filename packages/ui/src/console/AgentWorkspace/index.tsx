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
  /** The Terminal view: the live screen and the box to write it. */
  terminal: ReactNode;
  /** The Plan view: what it is doing, what it hands the reader, its tasks. */
  plan: ReactNode;
  /** The metadata column: facts, the live view and the conversation. */
  aside: ReactNode;
  /** The terminal's address and how its screen reads, at the end of the header row. */
  status?: ReactNode;
}

/**
 * One agent open beside the list. The main column starts with one header
 * row: the name, the Terminal and Plan switch on its baseline, and the
 * terminal's address and state at the right, in small text. Under it, the
 * view picked. The metadata sits in a column of its own on the right,
 * divided by a hairline down the pane's whole height, or under the view
 * on a narrow pane. From 820 px of pane the page fills it: the screen
 * scrolls inside its own area and the box to write it stays at the bottom.
 */
export function AgentWorkspace({
  name,
  view,
  onView,
  terminal,
  plan,
  aside,
  status = null,
}: AgentWorkspaceProps) {
  const id = useId();
  return (
    <article
      className="console-detail console-agent-workspace"
      aria-labelledby={`${id}-title`}
    >
      <div className="console-agent-layout">
        <div className="console-agent-main">
          <header className="console-agent-head">
            <h2 id={`${id}-title`}>{name}</h2>
            <SegmentedSwitch
              label="View"
              options={AgentViews.options}
              value={view}
              onChange={onView}
            />
            {status ? (
              <div className="console-agent-head-status">{status}</div>
            ) : null}
          </header>
          {/* Both views stay mounted, so text written in one survives a look at the other. */}
          <div
            className="console-agent-view"
            data-view="terminal"
            hidden={view !== "terminal"}
          >
            {terminal}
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
