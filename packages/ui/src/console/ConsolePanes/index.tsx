// biome-ignore-all lint/a11y/noNoninteractiveTabindex: baseline in architecture.json
// biome-ignore-all lint/nursery/noMisusedPromises: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { ReactNode } from "react";

import { ConsoleIcon } from "../ConsoleIcon";
import type { ConsoleLayout } from "../layout";
import { type Section, sectionNames } from "../sections";

/** What the ConsolePanes component draws from, and what it reports. */
export interface ConsolePanesProps {
  /** The section shown now; a wide pane takes its name. */
  section: Section;
  /** The frame's layout, which decides one pane or two. */
  layout: ConsoleLayout;
  /** The settings screen while it is open, across both panes; null when closed. */
  settings: ReactNode | null;
  /** The list fills both panes and the detail is not shown, as the Map and Radar do. */
  wide: boolean;
  /** The section's list. */
  list: ReactNode;
  /** The selected item, or null when nothing is selected. */
  detail: ReactNode | null;
  /** Shown in the item pane when nothing is selected, where there is a second pane. */
  emptyDetail?: ReactNode;
  /** Called when the reader leaves an item on a one-pane screen. */
  onBack(): void;
}

/**
 * The console's panes: settings across both, one wide pane named after its
 * section, or a list and its detail. On one pane the selected item replaces
 * the list and offers a back link; on two, the list stays and the item
 * opens beside it. Each pane can take focus, so it scrolls from the
 * keyboard; the wide pane holds its own scrolling, as the Map draws edge
 * to edge.
 */
export function ConsolePanes({
  section,
  layout,
  settings,
  wide,
  list,
  detail,
  emptyDetail,
  onBack,
}: ConsolePanesProps) {
  if (settings)
    return (
      <section
        className="console-pane console-pane-whole"
        aria-label="Settings"
        tabIndex={0}
      >
        {settings}
      </section>
    );
  if (wide)
    return (
      <section
        className="console-pane console-pane-whole console-pane-wide"
        aria-label={sectionNames[section]}
      >
        {list}
      </section>
    );
  if (layout === "single")
    return (
      <section
        className="console-pane console-pane-whole"
        aria-label={detail ? "Detail" : "List"}
        tabIndex={0}
      >
        {detail ? (
          <>
            <button type="button" className="console-back" onClick={onBack}>
              <ConsoleIcon name="back" />
              Back
            </button>
            {detail}
          </>
        ) : (
          list
        )}
      </section>
    );
  return (
    <>
      <section
        className="console-pane console-pane-list"
        aria-label="List"
        tabIndex={0}
      >
        {list}
      </section>
      <section
        className="console-pane console-pane-detail"
        aria-label="Detail"
        tabIndex={0}
      >
        {detail ?? emptyDetail ?? (
          <p className="console-empty">Select an item to see it here.</p>
        )}
      </section>
    </>
  );
}
