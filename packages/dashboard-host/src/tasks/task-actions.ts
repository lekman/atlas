import { Times } from "../core/times";
import type { TaskDatabase, TasksConfiguration } from "../core/types";
import { CalendarDate } from "./calendar-date";
import { TasksError } from "./errors";
import { PythonData } from "./python-data";
import { REF_PREFIX } from "./task-items";

/** The states a database item can be set to. */
export const STATES = [
  "todo",
  "doing",
  "review",
  "approved",
  "merged",
  "done",
  "dropped",
];
/** Business values, lowest first. */
export const VALUES = ["negative", "none", "low", "medium", "high", "veryHigh"];
/** Efforts, smallest first. */
export const EFFORTS = ["XS", "S", "M", "L", "XL"];

/** tasks_source.py's single-item writes: `act`, `set_state` and `assess_one`, each at the revision just read. */
export class TaskActions {
  /** @param database the task database */
  constructor(private readonly database: TaskDatabase) {}

  /** `_owner_force`: the operator acts from the page, so an agent's claim never stops a done, a move or an assessment. */
  static force(current: unknown): Record<string, boolean> {
    return PythonData.truthy(PythonData.get(current, "claim")) ||
      PythonData.truthy(PythonData.get(current, "claimedBy"))
      ? { force: true }
      : {};
  }

  /** The dates a move goes to; backlog is null. */
  static targets(today: string): Record<string, string | null> {
    return { today, tomorrow: Times.nextWorkingDay(today), backlog: null };
  }

  /** tasks.json, or the TasksError that it is not set up. */
  async configuration(): Promise<TasksConfiguration> {
    const configuration = await this.database.configuration();
    if (configuration === null) throw new TasksError("tasks.json isn't set up");
    return configuration;
  }

  /** `by`: who the database records the change as. */
  static by(configuration: TasksConfiguration): unknown {
    return PythonData.or(configuration.by ?? null, "Dashboard");
  }

  /** `act`: done or move one item, whoever has claimed it. */
  async act(
    ref: string,
    action: string,
    to: unknown,
    today: string,
  ): Promise<void> {
    const configuration = await this.configuration();
    const id = ref.slice(REF_PREFIX.length);
    const by = TaskActions.by(configuration);
    const current = await this.database.call(configuration, "task_get", { id });
    const revision = PythonData.item(current, "revision");
    if (action === "done") {
      await this.database.call(configuration, "task_complete", {
        by,
        id,
        revision,
        ...TaskActions.force(current),
      });
      return;
    }
    const targets = TaskActions.targets(today);
    if (typeof to !== "string" || !Object.hasOwn(targets, to))
      throw new TasksError("move needs to: today, tomorrow or backlog");
    await this.database.call(configuration, "task_update", {
      by,
      id,
      revision,
      scheduledFor: targets[to],
      ...TaskActions.force(current),
    });
  }

  /** `set_state`: one item's state; done goes through task_complete. */
  async setState(ref: unknown, state: unknown): Promise<void> {
    const configuration = await this.configuration();
    if (typeof ref !== "string" || !ref.startsWith(REF_PREFIX))
      throw new TasksError("only task database items have a state");
    if (typeof state !== "string" || !STATES.includes(state))
      throw new TasksError(`state must be one of ${STATES.join(", ")}`);
    const id = ref.slice(REF_PREFIX.length);
    const current = await this.database.call(configuration, "task_get", { id });
    if (PythonData.get(current, "state") === state) return;
    const args = {
      by: TaskActions.by(configuration),
      id,
      revision: PythonData.item(current, "revision"),
      ...TaskActions.force(current),
    };
    if (state === "done")
      await this.database.call(configuration, "task_complete", args);
    else
      await this.database.call(configuration, "task_update", {
        ...args,
        state,
      });
  }

  /** `assess_one`: sets or clears business value, effort and due date. `fields` holds only the keys given. */
  async assessOne(
    ref: unknown,
    fields: Record<string, unknown>,
  ): Promise<void> {
    const configuration = await this.configuration();
    if (typeof ref !== "string" || !ref.startsWith(REF_PREFIX))
      throw new TasksError("only task database items can be assessed");
    const update: Record<string, unknown> = {};
    if (Object.hasOwn(fields, "value")) {
      if (fields.value !== null && !VALUES.includes(fields.value as string))
        throw new TasksError("value out of range");
      update.businessValue = fields.value;
    }
    if (Object.hasOwn(fields, "effort")) {
      if (fields.effort !== null && !EFFORTS.includes(fields.effort as string))
        throw new TasksError("effort out of range");
      update.effort = fields.effort;
    }
    if (Object.hasOwn(fields, "due")) {
      const due = fields.due === null ? null : CalendarDate.fromIso(fields.due);
      if (fields.due !== null && due === null)
        throw new TasksError("due must be YYYY-MM-DD or null");
      update.due = due;
    }
    if (Object.keys(update).length === 0)
      throw new TasksError("nothing to change");
    const id = ref.slice(REF_PREFIX.length);
    const current = await this.database.call(configuration, "task_get", { id });
    await this.database.call(configuration, "task_update", {
      by: TaskActions.by(configuration),
      id,
      revision: PythonData.item(current, "revision"),
      ...update,
      ...TaskActions.force(current),
    });
  }
}
