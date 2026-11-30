import type { StatusPalette } from "@atlas/starmap-scene";

import type { RosterRow } from "../roster";

/** One row's height in pixels: the name over its status line, or the Follow button. */
export const ROW = 34;

/** Props of one ship in the fleet roster. */
export type FleetRowProps = Readonly<{
  row: RosterRow;
  /** The world's status colours, for the ship's dot. */
  palette: StatusPalette;
  /** Whether the camera follows this ship. */
  followed: boolean;
  /** Called with the ship to follow, or null to let the camera roam again. */
  onFollow(id: string | null): void;
}>;

/**
 * One ship in the fleet roster: a status dot, its name over its status in
 * the world's words and its system, and Follow, which keeps the plain word
 * in every world. A long name ends in an ellipsis, so every row is the
 * same height.
 */
export function FleetRow({ row, palette, followed, onFollow }: FleetRowProps) {
  return (
    <li
      style={{
        display: "grid",
        gridTemplateColumns: "10px 1fr auto",
        alignItems: "center",
        gap: 8,
        height: ROW,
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
}
