import { Times } from "../core/times";
import { PythonData } from "./python-data";

/** A database item's ref starts with this. */
export const REF_PREFIX = "db:";
/** The database's priority words as the page's. */
const PRIORITY: Record<string, string> = {
  high: "high",
  normal: "medium",
  low: "low",
};

/** tasks_source.py's `_item`: one task database item in the page's shape. */
export class TaskItems {
  /** `REF_PREFIX + s["id"]`, with Python's errors for a missing or non-text id. */
  static ref(task: unknown): string {
    const id = PythonData.item(task, "id");
    if (typeof id !== "string")
      throw PythonData.error(
        "TypeError",
        `can only concatenate str (not "${PythonData.typeName(id)}") to str`,
      );
    return REF_PREFIX + id;
  }

  /** A link only when it is https. */
  static link(value: unknown): string | null {
    return typeof value === "string" && value.startsWith("https://")
      ? value
      : null;
  }

  /** The item for the page. `details` is the details page's vault path, found by the caller. */
  static item(
    task: unknown,
    customer: unknown,
    today: string,
    order: number,
    details: string | null,
  ): Record<string, unknown> {
    const get = (key: string) => PythonData.get(task, key);
    const state = get("state");
    let day = get("scheduledFor");
    let band: string;
    if (state === "done")
      [band, day] = ["today", PythonData.or(get("doneOn"), today)];
    else if (!PythonData.truthy(day)) band = "unscheduled";
    else if (TaskItems.atMost(day, today)) band = "today";
    else band = day === Times.nextWorkingDay(today) ? "tomorrow" : "future";
    const flags = new Set<string>();
    if (PythonData.truthy(get("blocked"))) flags.add("blocked");
    if (get("kind") === "admin") flags.add("admin");
    if (state === "doing" || state === "review") flags.add("active");
    if (state === "approved" || state === "merged") flags.add(state);
    const priority = get("priority");
    const requests = PythonData.iterate(PythonData.or(get("pullRequests"), []))
      .filter((pull) => typeof pull === "string")
      .slice(0, 30);
    return {
      customer,
      band,
      day,
      title: PythonData.or(get("title"), "(no title)"),
      done: state === "done",
      state,
      priority:
        typeof priority === "string" && Object.hasOwn(PRIORITY, priority)
          ? PRIORITY[priority]
          : null,
      flags: [...flags].sort(),
      key: get("trackerKey"),
      link: TaskItems.link(get("trackerUrl")),
      meeting: null,
      order,
      ref: TaskItems.ref(task),
      details,
      source: "database",
      claimedBy: get("claimedBy"),
      quadrant: get("quadrant"),
      pullRequests: requests.length > 0 ? requests : null,
      revision: get("revision"),
      effort: get("effort"),
      value: get("businessValue"),
      due: get("due"),
    };
  }

  /** `day <= today` on text, with Python's TypeError for a day that is no text. */
  private static atMost(day: unknown, today: string): boolean {
    if (typeof day !== "string")
      throw PythonData.error(
        "TypeError",
        `'<=' not supported between instances of '${PythonData.typeName(day)}' and 'str'`,
      );
    return day <= today;
  }
}
