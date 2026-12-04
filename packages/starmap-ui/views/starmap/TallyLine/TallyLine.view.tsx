import { type StatsTally, StatsWords } from "../stats";

/** Props of one tally line. */
export type TallyLineProps = Readonly<{
  /** What the tally covers, as "Today" or "This week". */
  label: string;
  tally: StatsTally;
  /** More words after the tally, as the hours of a day. */
  extra?: string;
}>;

const gold = { color: "var(--gold, #e6d47a)", fontWeight: 600 } as const;
const term = { textDecoration: "none", cursor: "help" } as const;

/**
 * One line of a tally: its label, then XP and ore in gold and the tasks
 * done. XP and ore are the world's words; each names its real term,
 * value points and effort points, in a tooltip.
 */
export function TallyLine({ label, tally, extra }: TallyLineProps) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0 8px" }}>
      <span style={{ color: "var(--secondary)" }}>{label}</span>
      <span>
        <span style={gold}>{StatsWords.number(tally.xp)}</span>{" "}
        <abbr title="XP · value points" style={term}>
          XP
        </abbr>
        {" · "}
        <span style={gold}>{StatsWords.number(tally.ore)}</span>{" "}
        <abbr title="Ore · effort points" style={term}>
          ore
        </abbr>
        {" · "}
        {StatsWords.done(tally.done)}
        {extra ? ` · ${extra}` : null}
      </span>
    </div>
  );
}
