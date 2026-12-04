import { type MapStatsView, StatsWords } from "../stats";
import { TallyLine } from "../TallyLine";

/** Props of the pilot card's details. */
export type PilotDetailsProps = Readonly<{
  pilot: MapStatsView["pilot"];
  /** The id the card's Details button points at. */
  id: string;
}>;

const muted = { color: "var(--secondary)" } as const;

/** A reading on the last day and its 30-day average, in words. */
const reading = (
  last: number | null,
  average: number | null,
  words: (value: number | null) => string,
) =>
  average === null
    ? words(last)
    : `${words(last)} (30-day average ${words(average)})`;

/**
 * What the pilot card shows when it is open: the week's tally, the last
 * working day's ledger with its hours, the yield (XP per hour) and the
 * focus (the share of the day outside meetings), each beside its 30-day
 * average. A note says when the older points come from estimated sizes.
 */
export function PilotDetails({ pilot, id }: PilotDetailsProps) {
  const last = pilot.lastDay;
  const estimated = StatsWords.estimated(pilot.estimatedBefore);
  return (
    <div id={id} style={{ display: "grid", gap: 6, marginTop: 8 }}>
      <TallyLine label="This week" tally={pilot.week} />
      {last ? (
        <TallyLine
          label={`Last day, ${StatsWords.day(last.date)}`}
          tally={last}
          extra={StatsWords.hours(last.hours)}
        />
      ) : (
        <p style={{ margin: 0, ...muted }}>No working day recorded yet.</p>
      )}
      <dl
        style={{
          margin: 0,
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gap: "2px 10px",
        }}
      >
        <dt style={muted}>Yield</dt>
        <dd style={{ margin: 0 }}>
          {reading(
            pilot.yield.lastDay,
            pilot.yield.average30,
            StatsWords.perHour,
          )}
        </dd>
        <dt style={muted}>Focus</dt>
        <dd style={{ margin: 0 }}>
          {reading(
            pilot.focus.lastDay,
            pilot.focus.average30,
            StatsWords.focus,
          )}
        </dd>
      </dl>
      {estimated ? (
        <p style={{ margin: 0, fontSize: 11, ...muted }}>{estimated}.</p>
      ) : null}
    </div>
  );
}
