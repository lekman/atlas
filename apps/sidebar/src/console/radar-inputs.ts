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
   * (`tasks`, with the page's key for its client) that the worklist does
   * not hold is "closed", as the day report counts it, but only when the
   * worklist holds database tasks of that client: the worklist reads only
   * the clients the task database is set up for, so for any other client a
   * missing task says nothing, and the order shows it as to do. The
   * worklist is read again on every task change, so the counts follow.
   */
  static states(
    items: readonly WorkItem[],
    tasks: ReadonlyArray<{ id: string; client: string }> = [],
  ): DayStates {
    const out: Record<string, string> = {};
    const held = new Set<string>();
    const clients = new Set<string>();
    for (const item of items) {
      if (!item.ref?.startsWith(DATABASE)) continue;
      const id = item.ref.slice(DATABASE.length);
      held.add(id);
      clients.add(item.customer);
      const state = item.done ? "done" : item.state;
      if (state) out[id] = state;
    }
    for (const task of tasks)
      if (!held.has(task.id) && clients.has(task.client))
        out[task.id] = "closed";
    return out;
  }

  /** The refs of the tasks the worklist left out as questions, or none when it names none. */
  static questions(doc: unknown): string[] {
    const list = (doc as { questions?: unknown } | null)?.questions;
    return Array.isArray(list)
      ? list.filter((ref): ref is string => typeof ref === "string")
      : [];
  }

  /**
   * The day narrowed to the clients kept: the order and the wrap's lists
   * hold only their tasks. The order also leaves out the tasks that are
   * questions for the operator (`questions`, by ref), so progress counts
   * work only. The brief's load and the stand-up are the whole day's, so
   * they stay as they are.
   */
  static scopeDay(
    day: DayView | null,
    keep: (clientId: string) => boolean,
    questions: readonly string[] = [],
  ): DayView | null {
    if (!day) return null;
    const out: DayView = { ...day };
    const asked = new Set(questions);
    if (day.brief)
      out.brief = {
        ...day.brief,
        planned: day.brief.planned.filter(
          (t) => keep(t.clientId) && !asked.has(`db:${t.id}`),
        ),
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
