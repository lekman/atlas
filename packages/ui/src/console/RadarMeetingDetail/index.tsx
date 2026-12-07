import { CalendarDays, CalendarGrid, type RadarMeeting } from "../radar-day";

/** What the RadarMeetingDetail component draws from, and what it reports. */
export interface RadarMeetingDetailProps {
  /** The meeting picked on the calendar. */
  meeting: RadarMeeting;
  /** A client's name, by its key. */
  clientName(client: string): string;
}

const longDay = CalendarDays.longName;

/** When a meeting is, naming the end's day too when it ends on another day. */
function whenWords(m: RadarMeeting): string {
  const day = longDay(m.start);
  if (m.allDay) {
    // An all-day meeting ends at the midnight after its last day.
    const last = new Date(m.end.getTime() - 1);
    return CalendarGrid.sameDay(m.start, last)
      ? `${day}, all day`
      : `${day} to ${longDay(last)}, all day`;
  }
  return CalendarGrid.sameDay(m.start, m.end)
    ? `${day}, ${CalendarGrid.time(m.start)}–${CalendarGrid.time(m.end)}`
    : `${day}, ${CalendarGrid.time(m.start)}, to ${longDay(m.end)}, ${CalendarGrid.time(m.end)}`;
}

/**
 * One meeting's details under the calendar: when, for whom, where and how
 * many are invited, and a Join link when the meeting has one. Only a link
 * that starts with https:// is offered.
 */
export function RadarMeetingDetail({
  meeting,
  clientName,
}: RadarMeetingDetailProps) {
  const when = whenWords(meeting);
  const join = meeting.join?.startsWith("https://") ? meeting.join : null;
  return (
    <section className="console-radar-card" aria-labelledby="radar-meeting">
      <h2 id="radar-meeting">{meeting.title}</h2>
      <dl className="console-radar-facts">
        <div>
          <dt>When</dt>
          <dd>{when}</dd>
        </div>
        <div>
          <dt>Client</dt>
          <dd>{clientName(meeting.client)}</dd>
        </div>
        {meeting.where ? (
          <div>
            <dt>Where</dt>
            <dd>{meeting.where}</dd>
          </div>
        ) : null}
        {meeting.who ? (
          <div>
            <dt>Invited</dt>
            <dd>{meeting.who} people</dd>
          </div>
        ) : null}
      </dl>
      {join ? (
        <a
          className="console-chip"
          href={join}
          target="_blank"
          rel="noopener noreferrer"
        >
          Join
        </a>
      ) : null}
    </section>
  );
}
