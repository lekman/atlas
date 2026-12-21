// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { useId } from "react";

import { HudShape } from "../hud";
import { HudControls } from "../hud-controls";
import { LEVEL_RING_SIZE, LevelRing } from "../LevelRing";
import { PilotDetails } from "../PilotDetails";
import { StreakMark } from "../StreakMark";
import { type MapStatsView, StatsWords } from "../stats";
import { TallyLine } from "../TallyLine";

/** Props of the pilot card. */
export type PilotCardProps = Readonly<{
  pilot: MapStatsView["pilot"];
  /** Whether the details show. */
  expanded: boolean;
  /** Called with the new choice when the Details button is pressed. */
  onExpand(expanded: boolean): void;
  /** Still under reduced motion: the ring's ticks change without a fade. */
  still: boolean;
  /** Collapses the card to its level pill; without it there is no close button. */
  onHide?(): void;
}>;

/** The ring's size in pixels. */
const RING = LEVEL_RING_SIZE;

/**
 * The reader's own progress, in the XP window at the map's bottom right, in the HUD
 * look: corner brackets in place of a box, the level as the one large
 * number inside a ring of ticks that fills with XP towards the next
 * level, today's tally, and the streak. Details opens the week, the last
 * day, the yield and the focus. XP is drawn in the pale stroke, never a
 * status hue, so it never reads as running or waiting.
 */
export function PilotCard({
  pilot,
  expanded,
  onExpand,
  still,
  onHide,
}: PilotCardProps) {
  const id = useId();
  const share = StatsWords.levelShare(pilot);
  const xp = `${StatsWords.number(pilot.xp)} of ${StatsWords.number(pilot.levelCeiling)} XP`;
  return (
    <section
      aria-label="Your progress"
      style={{
        ...HudShape.panel(12),
        width: "min(280px, 100%)",
        padding: "10px 14px 12px",
        color: "var(--hud-text)",
        font: "400 13px/1.4 var(--hud-face)",
        pointerEvents: "auto",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <strong style={{ ...HudShape.label, fontWeight: 400 }}>
          <span aria-hidden="true">Level</span>
          <span style={HudShape.unseen}>Level {pilot.level}</span>
        </strong>
        <span style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <StreakMark days={pilot.streak} />
        </span>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => onExpand(!expanded)}
          style={HudControls.tag}
        >
          Details <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
        </button>
        {onHide ? (
          <button
            type="button"
            aria-label="Hide your progress"
            onClick={onHide}
            style={HudControls.square}
          >
            ×
          </button>
        ) : null}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `${RING}px 1fr`,
          alignItems: "center",
          gap: 14,
          margin: "8px 0 10px",
        }}
      >
        <div
          role="progressbar"
          aria-label={`XP to level ${pilot.level + 1}`}
          aria-valuemin={pilot.levelFloor}
          aria-valuemax={pilot.levelCeiling}
          aria-valuenow={Math.min(pilot.levelCeiling, pilot.xp)}
          aria-valuetext={xp}
          title={xp}
          style={{ position: "relative", width: RING, height: RING }}
        >
          <LevelRing share={share} still={still} />
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
              font: "500 26px/1 var(--hud-face-figure)",
              fontVariantNumeric: "tabular-nums",
              color: "var(--hud-text)",
            }}
          >
            {pilot.level}
          </span>
        </div>
        <div aria-hidden="true" style={{ display: "grid", gap: 2 }}>
          <span style={HudShape.figure}>
            {StatsWords.number(pilot.xp)}
            <span style={{ ...HudShape.label, letterSpacing: "0.04em" }}>
              {" / "}
              {StatsWords.number(pilot.levelCeiling)} XP
            </span>
          </span>
          <span style={HudShape.label}>To level {pilot.level + 1}</span>
        </div>
      </div>
      <div
        style={{
          borderTop: "var(--hud-stroke-width) solid var(--hud-faint)",
          paddingTop: 8,
        }}
      >
        <TallyLine label="Today" tally={pilot.today} />
      </div>
      {expanded ? <PilotDetails pilot={pilot} id={id} /> : null}
    </section>
  );
}
