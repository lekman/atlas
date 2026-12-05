import { HudShape } from "../hud";
import { type MapStatsView, StatsWords } from "../stats";
import { TallyLine } from "../TallyLine";

/** Props of the pilot card's details. */
export type PilotDetailsProps = Readonly<{
  pilot: MapStatsView["pilot"];
  /** The id the card's Details button points at. */
  id: string;
}>;

/** Props of one reading: the last day's value and its 30-day average. */
type ReadingProps = Readonly<{
  last: number | null;
  average: number | null;
  words: (value: number | null) => string;
}>;

/**
 * A reading: the last day's value on the first line, and its 30-day
 * average on a second, quieter line in small caps, tracked less than a
 * label so it fits the card's width on one line. With no average, only
 * the value shows.
 */
function Reading({ last, average, words }: ReadingProps) {
  return (
    <dd style={{ margin: 0, display: "grid", gap: 1 }}>
      <span style={HudShape.figure}>{words(last)}</span>
      {average === null ? null : (
        <span
          style={{
            ...HudShape.dense,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          30-day average {words(average)}
        </span>
      )}
    </dd>
  );
}

/**
 * What the pilot card shows when it is open, under a faint rule: the
 * week's tally, the last working day's ledger with its hours, the yield
 * (XP per hour) and the focus (the share of the day outside meetings),
 * each under its label and over its 30-day average. A note says when the older points come
 * from estimated sizes.
 */
export function PilotDetails({ pilot, id }: PilotDetailsProps) {
  const last = pilot.lastDay;
  const estimated = StatsWords.estimated(pilot.estimatedBefore);
  return (
    <div
      id={id}
      style={{
        ...HudShape.rule,
        display: "grid",
        gap: 8,
        marginTop: 8,
        paddingTop: 8,
      }}
    >
      <TallyLine label="This week" tally={pilot.week} />
      {last ? (
        <TallyLine
          label={`Last day, ${StatsWords.day(last.date)}`}
          tally={last}
          extra={StatsWords.hours(last.hours)}
        />
      ) : (
        <p style={{ margin: 0, ...HudShape.quiet }}>
          No working day recorded yet.
        </p>
      )}
      <dl style={{ margin: 0, display: "grid", gap: 8 }}>
        <div style={{ display: "grid", gap: 1 }}>
          <dt style={HudShape.label}>Yield</dt>
          <Reading
            last={pilot.yield.lastDay}
            average={pilot.yield.average30}
            words={StatsWords.perHour}
          />
        </div>
        <div style={{ display: "grid", gap: 1 }}>
          <dt style={HudShape.label}>Focus</dt>
          <Reading
            last={pilot.focus.lastDay}
            average={pilot.focus.average30}
            words={StatsWords.focus}
          />
        </div>
      </dl>
      {estimated ? (
        <p style={{ margin: 0, ...HudShape.quiet }}>{estimated}.</p>
      ) : null}
    </div>
  );
}
