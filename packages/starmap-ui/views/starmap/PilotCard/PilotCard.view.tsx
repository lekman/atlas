import { useId } from "react";

import { PilotDetails } from "../PilotDetails";
import { type MapStatsView, StatsWords } from "../stats";
import { StreakMark } from "../StreakMark";
import { TallyLine } from "../TallyLine";

/** Props of the pilot card. */
export type PilotCardProps = Readonly<{
  pilot: MapStatsView["pilot"];
  /** Whether the details show. */
  expanded: boolean;
  /** Called with the new choice when the Details button is pressed. */
  onExpand(expanded: boolean): void;
  /** Still under reduced motion: the XP bar does not slide. */
  still: boolean;
}>;

const detailsButton = {
  minHeight: 24,
  padding: "0 8px",
  font: "inherit",
  color: "inherit",
  background: "none",
  border: "1px solid var(--line)",
  borderRadius: 4,
  cursor: "pointer",
} as const;

/**
 * The reader's own progress, at the top centre of the map: the level, an
 * XP bar from the level's first XP to the next level's, today's XP and
 * tasks done, and the streak. Details opens the week, the last day, the
 * yield and the focus. XP fills the bar in gold, never a status hue, so it
 * never reads as running or waiting.
 */
export function PilotCard({
  pilot,
  expanded,
  onExpand,
  still,
}: PilotCardProps) {
  const id = useId();
  const share = StatsWords.levelShare(pilot);
  const xp = `${StatsWords.number(pilot.xp)} of ${StatsWords.number(pilot.levelCeiling)} XP`;
  return (
    <section
      aria-label="Your progress"
      style={{
        width: "min(280px, 100%)",
        padding: "8px 10px",
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 8,
        color: "var(--text)",
        font: "400 12px/1.4 var(--face-label)",
        pointerEvents: "auto",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <strong style={{ letterSpacing: "0.08em" }}>Level {pilot.level}</strong>
        <span style={{ flex: 1 }}>
          <StreakMark days={pilot.streak} />
        </span>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => onExpand(!expanded)}
          style={detailsButton}
        >
          Details <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
        </button>
      </div>
      <div
        role="progressbar"
        aria-label={`XP to level ${pilot.level + 1}`}
        aria-valuemin={pilot.levelFloor}
        aria-valuemax={pilot.levelCeiling}
        aria-valuenow={Math.min(pilot.levelCeiling, pilot.xp)}
        aria-valuetext={xp}
        title={xp}
        style={{
          height: 6,
          margin: "6px 0",
          background: "var(--line)",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${share * 100}%`,
            height: "100%",
            background: "var(--gold, #e6d47a)",
            transition: still ? "none" : "width 0.4s ease",
          }}
        />
      </div>
      <TallyLine label="Today" tally={pilot.today} />
      {expanded ? <PilotDetails pilot={pilot} id={id} /> : null}
    </section>
  );
}
