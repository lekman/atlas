import type { DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

import { FoldCard } from "../FoldCard";

/** What the RadarStandup component draws from, and what it reports. */
export interface RadarStandupProps {
  /** The day's stand-up, as the reader confirmed it. */
  standup: NonNullable<DayView["standup"]>;
  /** Where the open or closed choice is kept; left out, the browser's storage, and null keeps nothing. */
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
}

/**
 * The morning stand-up, folded. Closed, it shows today's intention with
 * its virtue as a badge, which is what the reader looks back at during
 * the day. The button at the top right opens the other parts: yesterday's
 * good, whether yesterday's promise was kept, the impediment, who to
 * coordinate with, and today's promises, which the wrap checks in the
 * evening. The virtue badge is grey, because it is not a status.
 */
export function RadarStandup({ standup, storage }: RadarStandupProps) {
  const rows: Array<[string, string]> = [
    ["Yesterday's good", standup.yesterdaysGood],
    [
      "Yesterday's promise",
      `${DayWords.kept(standup.promiseKept.answer)}. ${standup.promiseKept.evidence}`,
    ],
    ["Impediment", standup.impediment],
    ["Coordination", standup.coordination],
  ];
  const summary = (
    <>
      {standup.confirmed ? null : (
        <p className="console-radar-quiet">Not confirmed yet.</p>
      )}
      <p className="console-standup-intention">
        {standup.intention}{" "}
        <span className="console-badge">{DayWords.virtue(standup.virtue)}</span>
      </p>
    </>
  );
  return (
    <FoldCard
      title="Stand-up"
      memoryKey="atlas.console.standupDetails"
      summary={summary}
      {...(storage === undefined ? {} : { storage })}
    >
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
    </FoldCard>
  );
}
