import { PythonText } from "../core/python-text";
import { ToolAnswers } from "../core/tool-answers";
import type { TaskDatabase } from "../core/types";
import { TasksError } from "./errors";
import { PythonData } from "./python-data";
import { EFFORTS, TaskActions, VALUES } from "./task-actions";
import { REF_PREFIX } from "./task-items";

/** tasks_source.py's many-item writes: `grade_many` and `act_many`. One refusal never stops the rest. */
export class TaskBatches {
  /**
   * @param database the task database
   * @param actions the single-item writes, for tasks.json and the claim rule
   */
  constructor(
    private readonly database: TaskDatabase,
    private readonly actions: TaskActions,
  ) {}

  /** `grade_many`: business value and effort on several items. */
  async gradeMany(
    grades: readonly unknown[],
  ): Promise<{ graded: string[]; skipped: Record<string, unknown>[] }> {
    const configuration = await this.actions.configuration();
    const by = TaskActions.by(configuration);
    const graded: string[] = [];
    const skipped: Record<string, unknown>[] = [];
    for (const grade of grades) {
      const ref = PythonData.isDict(grade)
        ? PythonData.get(grade, "ref")
        : null;
      if (typeof ref !== "string" || !ref.startsWith(REF_PREFIX)) {
        skipped.push({ ref, why: "not a database item" });
        continue;
      }
      const value = PythonData.get(grade, "value");
      const effort = PythonData.get(grade, "effort");
      if (
        !VALUES.includes(value as string) ||
        !EFFORTS.includes(effort as string)
      ) {
        skipped.push({ ref, why: "value or effort out of range" });
        continue;
      }
      const id = ref.slice(REF_PREFIX.length);
      try {
        const current = await this.database.call(configuration, "task_get", {
          id,
        });
        await this.database.call(configuration, "task_update", {
          by,
          id,
          revision: PythonData.item(current, "revision"),
          businessValue: value,
          effort,
          ...TaskActions.force(current),
        });
        graded.push(ref);
      } catch (error) {
        skipped.push({
          ref,
          why: PythonText.cut(ToolAnswers.message(error), 120),
        });
      }
    }
    return { graded, skipped };
  }

  /** `act_many`: several items to one band; closed items and items already there are skipped. */
  async actMany(
    refs: readonly unknown[],
    to: unknown,
    today: string,
  ): Promise<{ moved: string[]; skipped: Record<string, unknown>[] }> {
    const configuration = await this.actions.configuration();
    const targets = TaskActions.targets(today);
    if (typeof to !== "string" || !Object.hasOwn(targets, to))
      throw new TasksError("move needs to: today, tomorrow or backlog");
    const target = targets[to] ?? null;
    const by = TaskActions.by(configuration);
    const moved: string[] = [];
    const skipped: Record<string, unknown>[] = [];
    for (const ref of refs) {
      if (typeof ref !== "string" || !ref.startsWith(REF_PREFIX)) {
        skipped.push({ ref, why: "not a database item" });
        continue;
      }
      const id = ref.slice(REF_PREFIX.length);
      try {
        const current = await this.database.call(configuration, "task_get", {
          id,
        });
        const state = PythonData.get(current, "state");
        if (state === "done" || state === "dropped")
          skipped.push({ ref, why: "closed" });
        else if (PythonData.get(current, "scheduledFor") === target)
          skipped.push({ ref, why: "already there" });
        else {
          await this.database.call(configuration, "task_update", {
            by,
            id,
            revision: PythonData.item(current, "revision"),
            scheduledFor: target,
            ...TaskActions.force(current),
          });
          moved.push(ref);
        }
      } catch (error) {
        skipped.push({
          ref,
          why: PythonText.cut(ToolAnswers.message(error), 120),
        });
      }
    }
    return { moved, skipped };
  }
}
