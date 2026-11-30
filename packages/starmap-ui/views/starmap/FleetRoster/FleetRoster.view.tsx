import type { StatusPalette } from "@atlas/starmap-scene";

import type { RosterRow } from "../roster";

/** One row's height in pixels: the name over its status line, or the Follow button. */
const ROW = 34;
/** The rows the list shows before it scrolls. */
const FLEET_SHOWN = 5;

/** Props of the fleet roster. */
export type FleetRosterProps = Readonly<{
  rows: readonly RosterRow[];
  /** The world's status colours, for each ship's dot. */
  palette: StatusPalette;
  /** The ship the camera follows, or null. */
  following: string | null;
  /** Called with a ship to follow, or null to let the camera roam again. */
  onFollow(id: string | null): void;
}>;

/**
 * The fleet roster: every ship with its status in the world's words and its
 * system, the ones that need the reader first. Follow pins the camera to a
 * ship; the button keeps the plain word in every world. Five ships show;
 * a longer fleet scrolls inside the list, so the panel keeps its size.
 */
export function FleetRoster({
  rows,
  palette,
  following,
  onFollow,
}: FleetRosterProps) {
  if (!rows.length)
    return (
      <p style={{ margin: 0, color: "var(--secondary)" }}>No ships yet.</p>
    );
  return (
    <ul
      aria-label="Ships"
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "grid",
        gridAutoRows: ROW,
        gap: 4,
        maxHeight: FLEET_SHOWN * ROW + (FLEET_SHOWN - 1) * 4,
        overflowY: "auto",
      }}
    >
      {rows.map((row) => {
        const followed = row.id === following;
        return (
          <li
            key={row.id}
            style={{
              display: "grid",
              gridTemplateColumns: "10px 1fr auto",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                background: palette[row.status],
              }}
            />
            <span style={{ minWidth: 0 }}>
              <span
                style={{
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {row.name}
              </span>
              <small
                style={{
                  display: "block",
                  color: "var(--secondary)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {row.word} · {row.system}
              </small>
            </span>
            <button
              type="button"
              aria-pressed={followed}
              aria-label={
                followed ? `Stop following ${row.name}` : `Follow ${row.name}`
              }
              onClick={() => onFollow(followed ? null : row.id)}
              style={{
                minHeight: 28,
                padding: "2px 8px",
                font: "inherit",
                color: "inherit",
                background: followed ? "var(--line)" : "none",
                border: "1px solid var(--line)",
                borderRadius: 4,
                cursor: "pointer",
              }}
            >
              {followed ? "Following" : "Follow"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
