import { StatsWords } from "../stats";

/** Props of the streak mark. */
export type StreakMarkProps = Readonly<{
  /** Working days in a row with a task done. */
  days: number;
}>;

/** Hidden on screen, read by a screen reader. */
const spoken = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

/**
 * The streak: a flame and "5 days", from the first day on; nothing with no
 * streak. The flame is gold, as XP is, never a status hue. A screen reader
 * hears "5 days in a row with a task done".
 */
export function StreakMark({ days }: StreakMarkProps) {
  const words = StatsWords.streak(days);
  if (!words) return null;
  return (
    <span
      title="Working days in a row with a task done"
      style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
    >
      <svg width="10" height="12" viewBox="0 0 12 14" aria-hidden="true">
        <path
          d="M6 0C7 3 10 4.5 10 8.5A4 4 0 0 1 2 8.5C2 6.5 3 5.5 4 4.5C4 6 4.8 7 5.6 7C5.6 4.5 4.8 2.5 6 0Z"
          fill="var(--gold, #e6d47a)"
        />
      </svg>
      {words}
      <span style={spoken}> in a row with a task done</span>
    </span>
  );
}
