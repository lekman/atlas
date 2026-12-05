import { HudShape } from "../hud";
import { StatsWords } from "../stats";

/** Props of the streak mark. */
export type StreakMarkProps = Readonly<{
  /** Working days in a row with a task done. */
  days: number;
}>;

/**
 * The streak: a flame drawn as a hairline and "5 days" in small caps, from
 * the first day on; nothing with no streak. The flame is the pale stroke,
 * never a status hue. A screen reader hears "5 days in a row with a task
 * done".
 */
export function StreakMark({ days }: StreakMarkProps) {
  const words = StatsWords.streak(days);
  if (!words) return null;
  return (
    <span
      title="Working days in a row with a task done"
      style={{
        ...HudShape.label,
        color: "var(--hud-text)",
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
      }}
    >
      <svg
        width="10"
        height="12"
        viewBox="0 0 12 14"
        aria-hidden="true"
        style={HudShape.glow}
      >
        <path
          d="M6 0.8C7 3.6 10 5 10 8.6A4 4 0 0 1 2 8.6C2 6.6 3 5.6 4 4.6C4 6 4.8 7 5.6 7C5.6 4.6 4.8 2.6 6 0.8Z"
          fill="none"
          stroke="var(--hud-stroke)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      </svg>
      {words}
      <span style={HudShape.unseen}> in a row with a task done</span>
    </span>
  );
}
