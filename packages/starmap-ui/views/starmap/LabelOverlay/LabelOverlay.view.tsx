// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { HudShape } from "../hud";
import type { PlacedLabel } from "../labels";
import { LabelPlaces } from "../labels";

/** Props of the labels over the Star Map. */
export type LabelOverlayProps = Readonly<{
  /** The labels this frame shows, already placed on the canvas. */
  labels: readonly PlacedLabel[];
}>;

/** A label wraps at this width, so a long task title stays beside its rock. */
const LABEL_WIDTH = 240;

/** A title shows at most this many lines, then ends in an ellipsis. */
const TITLE_LINES = 3;

/** How far the leader's foot stops short of the body's centre, so it never covers the body or its status ring. */
const LEADER_GAP = 6;

/** The horizontal offset `LabelPlaces.transform` sets between a body and its label. */
const LABEL_OFFSET = 14;

/** A hairline in the HUD's stroke. */
const HAIRLINE = "var(--hud-stroke-width) solid var(--hud-hairline)";

/**
 * The leader: a hairline down the label's edge nearest its body, then a
 * short elbow towards the body it names, ending before the body so its
 * status colour and ring stay clear. Its height is 30% of the label's,
 * because `LabelPlaces.transform` lifts a label by 130% of its height. A
 * label on the left of its body mirrors it.
 */
const leader = (left: boolean) =>
  ({
    position: "absolute",
    [left ? "left" : "right"]: "100%",
    top: "100%",
    width: LABEL_OFFSET - LEADER_GAP,
    height: "30%",
    [left ? "borderLeft" : "borderRight"]: HAIRLINE,
    borderBottom: HAIRLINE,
    ...HudShape.glow,
  }) as const;

/**
 * The names beside each body on the Star Map, with the world's noun and the
 * real term in small caps underneath. Each label hangs off a hairline
 * leader to its body. A system's name is set in tracked caps; a planet's,
 * a ship's and a task's stay in sentence case, so a long title reads as a
 * sentence. Text is at least 13 px, and the caps line at least 11 px.
 * A long title wraps and stops at three lines. Where a crowd leaves no
 * room on the right, a label hangs on the left of its body, set flush
 * right. Hidden from screen
 * readers: the canvas has its own name, and the panels list the same
 * things as text. Colours and faces come from the theme's `--hud-*`
 * variables.
 */
export function LabelOverlay({ labels }: LabelOverlayProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {labels.map((label) => {
        const system = label.kind === "system";
        const left = label.side === "left";
        return (
          <div
            key={LabelPlaces.key(label)}
            className={`starmap-label starmap-label-${label.kind}`}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "max-content",
              maxWidth: LABEL_WIDTH,
              [left ? "paddingRight" : "paddingLeft"]: 8,
              [left ? "borderRight" : "borderLeft"]: HAIRLINE,
              textAlign: left ? "right" : undefined,
              transform: LabelPlaces.transform(label),
              opacity: label.opacity,
              color: "var(--hud-text)",
              font: `400 ${system ? 12 : 13}px/1.25 var(--hud-face)`,
              letterSpacing: system ? "var(--hud-tracking)" : "0.01em",
              textTransform: system ? "uppercase" : undefined,
              textShadow: "0 0 4px var(--map-ground, #000)",
            }}
          >
            <span aria-hidden="true" style={leader(left)} />
            <span
              className="starmap-label-title"
              style={{
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: TITLE_LINES,
                overflow: "hidden",
                overflowWrap: "anywhere",
              }}
            >
              {label.text}
            </span>
            <small
              style={{
                ...HudShape.label,
                display: "block",
                marginTop: 2,
              }}
            >
              {label.detail}
            </small>
          </div>
        );
      })}
    </div>
  );
}
