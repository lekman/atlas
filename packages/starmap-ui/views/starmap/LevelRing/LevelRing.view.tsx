import { HudShape } from "../hud";

/** Ticks round the level ring; every twelfth is longer, as a scale's quarter marks. */
const TICKS = 48;

/** The ring's size in pixels, and the outer radius its ticks start from. */
export const LEVEL_RING_SIZE = 64;
const RING = LEVEL_RING_SIZE;
const OUTER = 30;

/** Props of the level ring. */
export type LevelRingProps = Readonly<{
  /** How much of the level is done, from 0 to 1. */
  share: number;
  /** Still under reduced motion: ticks change without a fade. */
  still: boolean;
}>;

/** The level ring: a scale of ticks, lit from the top clockwise as XP fills the level. */
export function LevelRing({ share, still }: LevelRingProps) {
  const lit = Math.round(share * TICKS);
  const centre = RING / 2;
  return (
    <svg
      width={RING}
      height={RING}
      viewBox={`0 0 ${RING} ${RING}`}
      aria-hidden="true"
      style={{ display: "block", ...HudShape.glow }}
    >
      <circle
        cx={centre}
        cy={centre}
        r={OUTER - 9}
        fill="none"
        stroke="var(--hud-faint)"
        strokeWidth={1}
      />
      {Array.from({ length: TICKS }, (_, i) => {
        const angle = (i / TICKS) * 2 * Math.PI - Math.PI / 2;
        const length = i % 12 === 0 ? 6 : 4;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return (
          <line
            key={i}
            x1={centre + cos * OUTER}
            y1={centre + sin * OUTER}
            x2={centre + cos * (OUTER - length)}
            y2={centre + sin * (OUTER - length)}
            stroke={i < lit ? "var(--hud-stroke)" : "var(--hud-faint)"}
            strokeWidth={1}
            style={{ transition: still ? "none" : "stroke 0.4s ease" }}
          />
        );
      })}
    </svg>
  );
}
