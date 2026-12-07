import type { DayStates, DayView } from "@atlas/starmap-ui";
import type { RadarMeeting } from "@atlas/ui/console";
import type { CalendarEvent, WorkItem } from "@atlas/ui/sidebar";

/** The prefix of a task database item's ref in the worklist. */
const DATABASE = "db:";

/** What Radar reads from the worklist and the calendars. */
export class RadarInputs {
  /**
   * Each task database item's state now, by task id, from the worklist:
   * "done" for one that is done, otherwise its state. A task of the order
   * (`ids`) that the worklist no longer holds is "closed", as the day
   * report counts it, once the worklist holds any database task; before
   * that nothing is known, and the order shows it as to do. The worklist
   * is read again on every task change, so the counts follow.
   */
  static states(
    items: readonly WorkItem[],
    ids: readonly string[] = [],
  ): DayStates {
    const out: Record<string, string> = {};
    const held = new Set<string>();
    for (const item of items) {
      if (!item.ref?.startsWith(DATABASE)) continue;
      const id = item.ref.slice(DATABASE.length);
      held.add(id);
      const state = item.done ? "done" : item.state;
      if (state) out[id] = state;
    }
    if (held.size) for (const id of ids) if (!held.has(id)) out[id] = "closed";
    return out;
  }

  /**
   * The day narrowed to the clients kept: the order and the wrap's lists
   * hold only their tasks. The brief's load and the stand-up are the whole
   * day's, so they stay as they are.
   */
  static scopeDay(
    day: DayView | null,
    keep: (clientId: string) => boolean,
  ): DayView | null {
    if (!day) return null;
    const out: DayView = { ...day };
    if (day.brief)
      out.brief = {
        ...day.brief,
        planned: day.brief.planned.filter((t) => keep(t.clientId)),
      };
    if (day.wrap)
      out.wrap = {
        ...day.wrap,
        done: day.wrap.done.filter((t) => keep(t.clientId)),
        moved: day.wrap.moved.filter((t) => keep(t.clientId)),
        held: day.wrap.held.filter((t) => keep(t.clientId)),
      };
    return out;
  }

  /**
   * The calendars' events as Radar's meetings, each with an id the picked
   * meeting keeps across readings: its client, start and title, and a
   * count when two events share all three.
   */
  static meetings(events: readonly CalendarEvent[]): RadarMeeting[] {
    const seen = new Map<string, number>();
    return events.map((e) => {
      const base = `${e.client}|${e.start.toISOString()}|${e.title}`;
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      return {
        id: count ? `${base}|${count}` : base,
        client: e.client,
        title: e.title,
        start: e.start,
        end: e.end,
        allDay: e.allDay,
        where: e.where ?? null,
        join: e.join ?? null,
        ...(e.who === undefined ? {} : { who: e.who }),
      };
    });
  }
}
