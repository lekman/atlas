import type { DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

/** What the WrapDetails component draws. */
export interface WrapDetailsProps {
  /** The evening wrap. */
  wrap: NonNullable<DayView["wrap"]>;
  /** The work it counted, each task once and none dropped. */
  work: NonNullable<DayView["wrap"]>["done"];
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/** The wrap's list: the work done, what moved and where to, what another session holds, the promise and tomorrow. */
export function WrapDetails({ wrap, work, clientName }: WrapDetailsProps) {
  return (
    <>
      <ul className="console-radar-list">
        {work.map((t) => (
          <li key={t.id} data-standing="done">
            {t.title}{" "}
            <span className="console-radar-quiet">
              {clientName(t.clientId)}
            </span>
          </li>
        ))}
        {wrap.moved.map((t) => (
          <li key={t.id} data-standing="moved">
            {t.title}{" "}
            <span className="console-radar-quiet">
              moves to {DayWords.day(t.to)}
            </span>
          </li>
        ))}
        {wrap.held.map((t) => (
          <li key={t.id} data-standing="open">
            {t.title}{" "}
            <span className="console-radar-quiet">held by {t.claimedBy}</span>
          </li>
        ))}
      </ul>
      {wrap.promiseKept ? (
        <p>
          <strong>Promise: {DayWords.kept(wrap.promiseKept.answer)}.</strong>{" "}
          {wrap.promiseKept.evidence}
        </p>
      ) : null}
      {wrap.tomorrow.length ? (
        <>
          <h3>Tomorrow</h3>
          <ul className="console-radar-list">
            {wrap.tomorrow.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
