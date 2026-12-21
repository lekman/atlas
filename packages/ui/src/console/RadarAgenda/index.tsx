import { CalendarGrid, type RadarMeeting } from "../radar-day";

/** What the RadarAgenda component draws from, and what it reports. */
export interface RadarAgendaProps {
  /** The meetings to pick today's from. */
  meetings: readonly RadarMeeting[];
  /** The time now, which marks the next meeting and those that have ended. */
  now: Date;
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** Called when the reader opens the calendar; without it there is no button, as where the calendar is already below. */
  onOpenCalendar?(): void;
}

/**
 * Today's meetings beside the order, in time order: the next one marked,
 * those that have ended quieter. It answers "when am I free today?" at a
 * glance; the Meetings area has the full calendar.
 */
export function RadarAgenda({
  meetings,
  now,
  clientName,
  onOpenCalendar,
}: RadarAgendaProps) {
  const today = meetings
    .filter((m) => !m.allDay && CalendarGrid.sameDay(m.start, now))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const next = CalendarGrid.next(today, now);
  return (
    <section className="console-radar-card" aria-labelledby="radar-agenda">
      <h2 id="radar-agenda">Meetings today</h2>
      {today.length === 0 ? (
        <p className="console-radar-quiet">No meetings today.</p>
      ) : (
        <ol className="console-radar-agenda">
          {today.map((m) => (
            <li
              key={m.id}
              data-ended={m.end <= now || undefined}
              aria-current={m === next ? "time" : undefined}
            >
              <span className="console-radar-time">
                {CalendarGrid.time(m.start)}–{CalendarGrid.time(m.end)}
              </span>
              <span className="console-radar-task">
                <span className="console-radar-title">{m.title}</span>
                <span className="console-radar-quiet">
                  {clientName(m.client)}
                  {m === next ? " · Next" : ""}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      {onOpenCalendar ? (
        <button type="button" className="console-chip" onClick={onOpenCalendar}>
          Open calendar
        </button>
      ) : null}
    </section>
  );
}
