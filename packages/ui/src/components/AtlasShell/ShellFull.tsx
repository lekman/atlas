// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Dataset, DetailsDocument } from "@atlas/core";
import type { World } from "@atlas/worlds";

import { DetailsPane } from "../DetailsPane";
import { HudReadout } from "../HudReadout";
import { Inspector, type InspectorAction } from "../Inspector";
import { type LogDrawer, LogPanel } from "../LogPanel";
import type { ShellLogState } from "./shell-log";
import type { ShellSelectionState } from "./shell-selection";

/** What the full view around the map takes. */
export interface ShellFullProps {
  dataset: Dataset;
  world: World;
  /** On a phone the HUD has no room: the selection is a sheet along the bottom. */
  isPhone: boolean;
  viewport: { width: number; height: number };
  /** The selection, its details and the camera. */
  view: Pick<
    ShellSelectionState,
    | "selected"
    | "detailsOpen"
    | "setDetailsOpen"
    | "camera"
    | "select"
    | "deselect"
  >;
  /** The log, newest first, and the selected record's log. */
  log: ShellLogState;
  /** The selected item's imported details document, if any. */
  document?: DetailsDocument;
  /** The day the view is read on. */
  today: string;
  /** How far the log drawer is open, as the reader left it. */
  drawer: LogDrawer;
  onDrawerChange(drawer: LogDrawer): void;
  /** The moment the log counts its last 24 hours back from. */
  now?: Date;
  onAction(action: InspectorAction, id: string): void;
  onOpenInObsidian(sourcePath: string): void;
}

/** The full view around the map: the HUD, the log, and the selected record and its details. */
export function ShellFull(props: ShellFullProps) {
  const { dataset, world, isPhone, view, log } = props;
  const { selected } = view;
  const inspector = selected ? (
    <Inspector
      dataset={dataset}
      world={world}
      id={selected}
      variant="embedded"
      onClose={view.deselect}
      onSelect={view.select}
      onAction={props.onAction}
    />
  ) : null;
  const detailsPane =
    selected && view.detailsOpen ? (
      <DetailsPane
        dataset={dataset}
        world={world}
        id={selected}
        {...(props.document ? { document: props.document } : {})}
        today={props.today}
        onClose={() => view.setDetailsOpen(false)}
        onSelect={view.select}
        onOpenInObsidian={props.onOpenInObsidian}
      />
    ) : null;
  return (
    <>
      {!isPhone && (
        <HudReadout
          world={world}
          dataset={dataset}
          camera={view.camera}
          viewport={props.viewport}
          onSelect={view.select}
          selectedId={selected}
          selected={inspector}
        />
      )}
      <LogPanel
        entries={log.entries}
        world={world}
        variant="panel"
        subject={log.subject}
        showingAllEvents={log.showingAllEvents}
        onShowAllEventsChange={log.setShowingAllEvents}
        // Open in full while an item's details are open; otherwise as
        // the reader left the drawer, shut to begin with.
        drawer={
          selected && view.detailsOpen && !isPhone ? "full" : props.drawer
        }
        onDrawerChange={props.onDrawerChange}
        now={props.now}
      />
      {isPhone
        ? selected && (
            <div className="atlas-phone-column">
              {detailsPane}
              <div className="atlas-sheet">{inspector}</div>
            </div>
          )
        : detailsPane && (
            <div className="atlas-details-layer">{detailsPane}</div>
          )}
    </>
  );
}
