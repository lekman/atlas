import { TRACKER_NAME } from "../../sidebar/details/model";
import type { RadarTicket } from "../radar";
import { TicketLanes } from "../radar-day";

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
}

/**
 * The trackers' tickets as a board, one lane for each place a ticket can
 * stand: not started, in progress, blocked and done. Each card names its
 * key, tracker, client and priority. Blocked is red and done is mint,
 * the console's status colours. A ticket that is a task offers Open task;
 * one that is not offers Plan, which hands it to Commander.
 */
export function RadarTicketBoard({
  tickets,
  clientName,
  onPlan,
  onOpenTask,
}: RadarTicketBoardProps) {
  return (
    <section className="console-radar-board" aria-label="Tickets">
      <p className="console-radar-quiet">{TicketLanes.perSystem(tickets)}</p>
      <div className="console-radar-lanes">
        {TicketLanes.of(tickets).map(({ lane, heading, tickets: list }) => (
          <section
            key={lane}
            className="console-radar-lane"
            aria-labelledby={`radar-lane-${lane}`}
          >
            <h2 id={`radar-lane-${lane}`}>
              {heading}{" "}
              <span className="console-radar-quiet">{list.length}</span>
            </h2>
            <ul>
              {list.map((t) => (
                <li
                  key={`${t.system}:${t.key}`}
                  className="console-radar-ticket"
                >
                  <span className="console-radar-quiet">
                    {t.key} · {TRACKER_NAME[t.system]} · {clientName(t.client)}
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
          </section>
        ))}
      </div>
    </section>
  );
}
