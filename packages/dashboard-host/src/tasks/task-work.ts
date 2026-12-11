import { Times } from "../core/times";
import type { Clock, Configuration } from "../core/types";
import type { DashboardEdit } from "./dashboard-edit";
import { EditError } from "./edit-error";
import { EditQueue } from "./edit-queue";
import { PythonData } from "./python-data";
import type { TaskActions } from "./task-actions";
import type { TaskBatches } from "./task-batches";
import { REF_PREFIX } from "./task-items";
import type { Worklist } from "./worklist";

/** What the edits need. */
export interface TaskWorkParts {
  configuration: Configuration;
  worklist: Worklist;
  actions: TaskActions;
  batches: TaskBatches;
  edit: DashboardEdit;
  clock: Clock;
}

/** dashboard_mcp.py's edits: each runs in the edit queue and answers with the worklist read again. */
export class TaskWork {
  private readonly queue = new EditQueue();

  /** @param parts the configuration, the worklist, the database writes, the Dashboard.md edit and the clock */
  constructor(private readonly parts: TaskWorkParts) {}

  /** Runs work in the edit queue, then answers `{ok: true, ...result, tasks}`. */
  locked(
    work: () => Promise<Record<string, unknown> | undefined>,
  ): Promise<Record<string, unknown>> {
    return this.queue.run(async () => {
      const result = (await work()) ?? {};
      return {
        ok: true,
        ...result,
        tasks: await this.parts.worklist.document(),
      };
    });
  }

  /** `edit_task`: closes or moves one item, in Dashboard.md or in the task database for a "db:" ref. */
  async editTask(
    args: Record<string, unknown>,
    action: "done" | "move",
  ): Promise<Record<string, unknown>> {
    const ref = PythonData.str(PythonData.or(PythonData.get(args, "ref"), ""));
    if (!ref) throw new EditError("ref is required");
    const to = PythonData.get(args, "to");
    return this.locked(async () => {
      const today = Times.localDate(this.parts.clock.now());
      if (ref.startsWith(REF_PREFIX))
        await this.parts.actions.act(ref, action, to, today);
      else
        await this.parts.edit.apply(
          this.parts.configuration.dashboard,
          ref,
          action,
          to,
          today,
        );
      return undefined;
    });
  }

  /** `grade_many`: grades 1 to 200 database items. */
  async gradeMany(
    args: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const grades = PythonData.get(args, "grades");
    if (!Array.isArray(grades) || grades.length === 0 || grades.length > 200)
      throw new Error("grades must list 1 to 200 items");
    return this.locked(() => this.parts.batches.gradeMany(grades));
  }

  /** `move_many`: moves 1 to 200 database items to one band. */
  async moveMany(
    args: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const refs = PythonData.get(args, "refs");
    const to = PythonData.get(args, "to");
    if (!Array.isArray(refs) || refs.length === 0 || refs.length > 200)
      throw new Error("refs must list 1 to 200 items");
    return this.locked(() =>
      this.parts.batches.actMany(
        refs,
        to,
        Times.localDate(this.parts.clock.now()),
      ),
    );
  }
}
