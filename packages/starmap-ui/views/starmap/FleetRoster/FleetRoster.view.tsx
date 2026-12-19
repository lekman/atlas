import type { StatusPalette } from "@atlas/starmap-scene";
import type { CSSProperties } from "react";

import { CameraHeld } from "../CameraHeld";
import { FleetRow, ROW } from "../FleetRow";
import { HudShape } from "../hud";
import { Roster, type RosterRow } from "../roster";

/** The rows the list shows before it scrolls. */
const FLEET_SHOWN = 5;
/** The gap between rows, in pixels. */
const GAP = 4;
/** A status heading's height in pixels: one line, cut with an ellipsis. */
const HEADING = 20;

/** Props of the fleet roster. */
export type FleetRosterProps = Readonly<{
  rows: readonly RosterRow[];
  /** The world's status colours, for each ship's dot. */
  palette: StatusPalette;
  /** The ship the camera follows, or null. */
  following: string | null;
  /** Called with a ship to follow, or null to let the camera roam again. */
  onFollow(id: string | null): void;
  /** Called with a ship to open as an agent in Agents; without it the rows have no Open agent button. */
  onOpen?(id: string): void;
  /** Shows the ships under a heading for each status, in the world's words. */
  grouped?: boolean;
  /** How many ships the reader's options leave out, to say so when none show. */
  hidden?: number;
  /** The reader moved the camera, so it stays where they left it until they follow a ship. */
  held?: boolean;
  /** Called to hand a held camera back to the director; without it the held line has no button. */
  onAuto?(): void;
}>;

/** The list's box: it scrolls past the height `Roster.height` gives it. */
const scroll: CSSProperties = {
  listStyle: "none",
  margin: 0,
  padding: 0,
  overflowY: "auto",
};
const size = { row: ROW, heading: HEADING, gap: GAP, shown: FLEET_SHOWN };
const rowsStyle: CSSProperties = {
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  gap: GAP,
};
const heading: CSSProperties = {
  position: "sticky",
  top: 0,
  zIndex: 1,
  height: HEADING,
  margin: 0,
  padding: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  ...HudShape.label,
  lineHeight: `${HEADING}px`,
  background: "var(--hud-menu)",
};

/**
 * The fleet roster: every ship with its status in the world's words and its
 * system, the ones that need the reader first. Grouped, the ships sit under
 * a heading for each status in the same order. Follow pins the camera to a
 * ship, and Open agent opens its agent. Rows and headings keep one line each, at a fixed height, so the
 * list shows exactly five ships, with the headings above them when grouped;
 * a longer fleet scrolls inside it, so the panel keeps its size. While the
 * reader holds the camera, a line above the list says so, beside Camera on
 * auto, which hands it back to the director in one step.
 */
export function FleetRoster(props: FleetRosterProps) {
  // One wrapper in both states, so the list keeps its scroll when the line comes and goes.
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {props.held ? (
        <CameraHeld {...(props.onAuto ? { onAuto: props.onAuto } : {})} />
      ) : null}
      <FleetList {...props} />
    </div>
  );
}

/** The roster's list of ships, or the line that says there are none. */
function FleetList(props: FleetRosterProps) {
  const { rows, palette, following, onFollow, hidden = 0 } = props;
  if (!rows.length)
    return (
      <p style={{ margin: 0, ...HudShape.quiet }}>
        {hidden ? `No ships to show; ${hidden} hidden.` : "No ships yet."}
      </p>
    );
  const row = (r: RosterRow) => (
    <FleetRow
      key={r.id}
      row={r}
      palette={palette}
      followed={r.id === following}
      onFollow={onFollow}
      {...(props.onOpen ? { onOpen: props.onOpen } : {})}
    />
  );
  if (!props.grouped)
    return (
      <ul
        aria-label="Ships"
        style={{
          ...scroll,
          ...rowsStyle,
          maxHeight: Roster.height(null, size),
        }}
      >
        {rows.map(row)}
      </ul>
    );
  const groups = Roster.groups(rows);
  return (
    <ul
      aria-label="Ships"
      style={{ ...scroll, maxHeight: Roster.height(groups, size) }}
    >
      {groups.map((group) => (
        <li key={group.status}>
          <h3 style={heading}>
            {group.word} ({group.rows.length})
          </h3>
          <ul aria-label={group.word} style={rowsStyle}>
            {group.rows.map(row)}
          </ul>
        </li>
      ))}
    </ul>
  );
}
