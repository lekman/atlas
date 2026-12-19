// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { TRACKER_NAME } from "../../sidebar/details/model";
import { safeUrl } from "../../sidebar/trackers/model";
import type { RadarTicket } from "../radar";
import { type LaneName, TicketLanes } from "../radar-day";

/** What the RadarTicketBoard component draws from, and what it reports. */
export interface RadarTicketBoardProps {
  /** Every ticket assigned to the reader. */
  tickets: readonly RadarTicket[];
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** Called with a ticket that is not yet a task, to plan it with Commander. */
  onPlan(ticket: RadarTicket): void;
  /** Called with a ticket that is already a task, to open the task. */
  onOpenTask(ticket: RadarTicket): void;
  /** Commander's open request about a ticket, in one line, shown in place of Plan; null for none. */
  planning?(ticket: RadarTicket): string | null;
}

/** The tickets of one lane as cards. */
function Cards({
  lane,
  list,
  clientName,
  onPlan,
  onOpenTask,
  planning = () => null,
}: Omit<RadarTicketBoardProps, "tickets"> & {
  lane: LaneName;
  list: readonly RadarTicket[];
}) {
  return (
    <ul>
      {list.map((t) => (
        <li key={`${t.system}:${t.key}`} className="console-radar-ticket">
          <span className="console-radar-quiet">
            {safeUrl(t.url) ? (
              <a
                href={safeUrl(t.url) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.key}
              </a>
            ) : (
              t.key
            )}{" "}
            · {TRACKER_NAME[t.system]} · {clientName(t.client)}
          </span>
          <span className="console-radar-title">{t.title}</span>
          <span className="console-radar-ticket-foot">
            <span
              className="console-badge"
              data-tone={lane === "waiting" ? undefined : lane}
            >
              {t.status ?? "No status"}
            </span>
            {t.priority ? (
              <span className="console-radar-quiet">{t.priority}</span>
            ) : null}
            {t.task ? (
              <button
                type="button"
                className="console-chip"
                onClick={() => onOpenTask(t)}
                aria-label={`Open task ${t.key}`}
              >
                Open task
              </button>
            ) : planning(t) ? (
              <span className="console-radar-quiet">{planning(t)}</span>
            ) : (
              <button
                type="button"
                className="console-chip"
                onClick={() => onPlan(t)}
                aria-label={`Plan ${t.key}`}
              >
                Plan
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The trackers' tickets as a board, one lane for each place a ticket can
 * stand: not started, in progress and blocked, with Done folded to a count
 * under them, because a done ticket needs nothing more. Each card names its
 * key, tracker, client and priority. Blocked is red and done is mint, the
 * console's status colours. A ticket that is a task offers Open task; one
 * that is not offers Plan, which hands it to Commander, and says so while
 * Commander plans it. A ticket's key links to it in its tracker.
 */
export function RadarTicketBoard({
  tickets,
  ...actions
}: RadarTicketBoardProps) {
  const lanes = TicketLanes.of(tickets);
  const done = lanes.find((l) => l.lane === "done");
  return (
    <section className="console-radar-board" aria-label="Tickets">
      <p className="console-radar-quiet">{TicketLanes.perSystem(tickets)}</p>
      <div className="console-radar-lanes">
        {lanes
          .filter((l) => l.lane !== "done")
          .map(({ lane, heading, tickets: list }) => (
            <section
              key={lane}
              className="console-radar-lane"
              aria-labelledby={`radar-lane-${lane}`}
            >
              <h2 id={`radar-lane-${lane}`}>
                {heading}{" "}
                <span className="console-radar-quiet">{list.length}</span>
              </h2>
              <Cards lane={lane} list={list} {...actions} />
            </section>
          ))}
      </div>
      {done?.tickets.length ? (
        <details className="console-radar-lane">
          <summary>
            Done{" "}
            <span className="console-radar-quiet">{done.tickets.length}</span>
          </summary>
          <Cards lane="done" list={done.tickets} {...actions} />
        </details>
      ) : null}
    </section>
  );
}
