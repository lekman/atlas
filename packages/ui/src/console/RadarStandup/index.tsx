import type { DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

/** What the RadarStandup component draws from, and what it reports. */
export interface RadarStandupProps {
  /** The day's stand-up, as the reader confirmed it. */
  standup: NonNullable<DayView["standup"]>;
}

/**
 * The morning stand-up, in the five parts the reader answered: yesterday's
 * good, today's intention and its virtue, whether yesterday's promise was
 * kept, the impediment and who to coordinate with. Today's promises close
 * it, because the wrap checks them in the evening.
 */
export function RadarStandup({ standup }: RadarStandupProps) {
  const rows: Array<[string, string]> = [
    ["Yesterday's good", standup.yesterdaysGood],
    ["Intention", `${standup.intention} (${DayWords.virtue(standup.virtue)})`],
    [
      "Yesterday's promise",
      `${DayWords.kept(standup.promiseKept.answer)}. ${standup.promiseKept.evidence}`,
    ],
    ["Impediment", standup.impediment],
    ["Coordination", standup.coordination],
  ];
  return (
    <section className="console-radar-card" aria-labelledby="radar-standup">
      <h2 id="radar-standup">Stand-up</h2>
      {standup.confirmed ? null : (
        <p className="console-radar-quiet">Not confirmed yet.</p>
      )}
      <dl className="console-radar-facts">
        {rows.map(([term, text]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {standup.promises.length ? (
        <>
          <h3>Promises</h3>
          <ul className="console-radar-list">
            {standup.promises.map((p) => (
              <li key={p.text}>{p.text}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
