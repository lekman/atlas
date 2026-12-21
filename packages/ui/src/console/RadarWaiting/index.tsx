import { formatAgo } from "../../sidebar/format";

/** An ask that waits on the reader and is a task, as Radar lists it. */
export interface RadarAsk {
  /** The task's id in the task database. */
  id: string;
  title: string;
  /** The client key it belongs to. */
  client: string;
  /** When it started waiting, ISO 8601. */
  since?: string;
}

/** What the RadarWaiting component draws from, and what it reports. */
export interface RadarWaitingProps {
  asks: readonly RadarAsk[];
  /** A client's name, by its key. */
  clientName(client: string): string;
  now: Date;
  /** Called with an ask's task id when the reader marks it done. */
  onDone(taskId: string): void;
  /** Called with an ask's task id when the reader opens it. */
  onOpen(taskId: string): void;
  /** The id of the task being marked done now, or null; every Done waits while one runs. */
  completing?: string | null;
}

/**
 * The asks that wait on the reader and are not in today's order, such as
 * those raised after the morning brief. Each has Done, which completes its
 * task today, and Open. The heading carries their number in the same
 * badge as the section tabs. Absent when there are none, so it never shows 0.
 */
export function RadarWaiting({
  asks,
  clientName,
  now,
  onDone,
  onOpen,
  completing = null,
}: RadarWaitingProps) {
  if (!asks.length) return null;
  return (
    <section className="console-radar-card" aria-labelledby="radar-waiting">
      <h2 id="radar-waiting">
        <span>Waiting on you</span>
        <span className="console-rail-count console-heading-count">
          {asks.length}
          <span className="console-visually-hidden"> waiting</span>
        </span>
      </h2>
      <ul className="console-radar-order">
        {asks.map((ask) => (
          <li key={ask.id} className="console-radar-ask">
            <span className="console-radar-task">
              <span className="console-radar-title">{ask.title}</span>
              <span className="console-radar-quiet">
                {clientName(ask.client) || "Other"}
                {ask.since
                  ? ` · waiting ${formatAgo(new Date(ask.since), now)}`
                  : ""}
              </span>
            </span>
            <span className="console-radar-actions">
              <button
                type="button"
                className="console-chip"
                aria-disabled={completing !== null || undefined}
                aria-label={`Done: ${ask.title}`}
                title="I have done this: complete the task today"
                onClick={() => completing === null && onDone(ask.id)}
              >
                Done
              </button>
              <button
                type="button"
                className="console-chip"
                aria-label={`Open ${ask.title}`}
                onClick={() => onOpen(ask.id)}
              >
                Open
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
