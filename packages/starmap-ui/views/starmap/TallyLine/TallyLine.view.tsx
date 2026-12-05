import type { ReactNode } from "react";

import { HudShape } from "../hud";
import { type StatsTally, StatsWords } from "../stats";

/** Props of one tally line. */
export type TallyLineProps = Readonly<{
  /** What the tally covers, as "Today" or "This week". */
  label: string;
  tally: StatsTally;
  /** More words after the tally, as the hours of a day. */
  extra?: string;
}>;

const term = {
  ...HudShape.label,
  textDecoration: "none",
  cursor: "help",
} as const;

/** One item of the tally; it never breaks inside, so "7.5 hours" stays together. */
const item = { whiteSpace: "nowrap" } as const;

/** The dot between items, where the line may wrap. */
const between = (at: number) => (
  <span key={`between-${at}`} style={HudShape.quiet}>
    {" · "}
  </span>
);

/**
 * One tally: its caps label, and under it XP, ore and the tasks done as
 * tabular figures, with each unit in small caps. The label always sits on
 * its own line, so every tally lines up the same way. Each item keeps its
 * number and its word together, and a long tally wraps only between
 * items. XP and ore are the world's words; each names its real term, value
 * points and effort points, in a tooltip.
 */
export function TallyLine({ label, tally, extra }: TallyLineProps) {
  const items: ReactNode[] = [
    <span key="xp" style={item}>
      {StatsWords.number(tally.xp)}{" "}
      <abbr title="XP · value points" style={term}>
        XP
      </abbr>
    </span>,
    <span key="ore" style={item}>
      {StatsWords.number(tally.ore)}{" "}
      <abbr title="Ore · effort points" style={term}>
        ore
      </abbr>
    </span>,
    <span key="done" style={item}>
      {StatsWords.done(tally.done)}
    </span>,
  ];
  if (extra)
    items.push(
      <span key="extra" style={{ ...item, ...HudShape.quiet }}>
        {extra}
      </span>,
    );
  return (
    <div style={{ display: "grid", gap: 1 }}>
      <span style={HudShape.label}>{label}</span>
      <span style={HudShape.figure}>
        {items.flatMap((part, i) => (i ? [between(i), part] : [part]))}
      </span>
    </div>
  );
}
