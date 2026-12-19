// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { Times } from "../core/times";
import { ToolAnswers } from "../core/tool-answers";
import type { ToolHandler } from "../core/types";
import { DashboardEdit } from "./dashboard-edit";
import { DetailsIndex } from "./details-index";
import { DetailsPages } from "./details-pages";
import { PythonData } from "./python-data";
import { SyncNow } from "./sync-now";
import { TaskActions } from "./task-actions";
import { TaskBatches } from "./task-batches";
import { TaskReads } from "./task-reads";
import { TaskToolTexts } from "./task-tool-texts";
import { TaskWork } from "./task-work";
import type { TaskToolPorts } from "./types";
import { Worklist } from "./worklist";

/**
 * The worklist tools: task_done, task_move, task_log, task_state,
 * task_assess, task_move_many, task_grade_many, worklist, details_read and
 * sync_now, each answering with the text the Python host sent.
 */
export class TaskTools {
  /** The worklist, which other tools read too. */
  readonly worklist: Worklist;
  /** The database reads. */
  readonly reads: TaskReads;
  private readonly actions: TaskActions;
  private readonly details: DetailsPages;
  private readonly work: TaskWork;
  private readonly sync: SyncNow;

  /** @param ports the service's real systems, or a spec's fakes */
  constructor(private readonly ports: TaskToolPorts) {
    const { configuration, database, vault, clock, log } = ports;
    this.reads = new TaskReads(database, new DetailsIndex(vault, clock));
    this.details = new DetailsPages(vault);
    this.worklist = new Worklist({
      configuration,
      vault,
      reads: this.reads,
      details: this.details,
      clock,
      log,
    });
    this.actions = new TaskActions(database);
    const batches = new TaskBatches(database, this.actions);
    const edit = new DashboardEdit(
      ports.dashboardFiles,
      ports.snapshots,
      clock,
    );
    this.work = new TaskWork({
      configuration,
      worklist: this.worklist,
      actions: this.actions,
      batches,
      edit,
      clock,
    });
    this.sync = new SyncNow({
      worklist: this.worklist,
      processes: ports.processes,
      configuration,
      mise: ports.mise,
      scripts: ports.scripts,
      log,
    });
  }

  /** Each tool's code, by its name. */
  handlers(): Record<string, ToolHandler> {
    const { log } = this.ports;
    const run = (
      name: string,
      work: () => Promise<unknown>,
      text?: (result: never) => string,
    ) => ToolAnswers.run(name, log, work, text);
    const get = (args: Record<string, unknown>, key: string) =>
      PythonData.get(args, key);
    const { ok, changed } = TaskToolTexts;
    return {
      task_done: (args) =>
        run("task_done", () => this.work.editTask(args, "done"), ok),
      task_move: (args) =>
        run("task_move", () => this.work.editTask(args, "move"), ok),
      task_log: (args) => run("task_log", () => this.taskLog(args), ok),
      task_state: (args) =>
        run(
          "task_state",
          () =>
            this.work.locked(async () =>
              this.actions
                .setState(get(args, "ref"), get(args, "state"))
                .then(() => undefined),
            ),
          ok,
        ),
      task_assess: (args) => {
        const fields = Object.fromEntries(
          ["value", "effort", "due"]
            .filter((key) => Object.hasOwn(args, key))
            .map((key) => [key, args[key]]),
        );
        return run(
          "task_assess",
          () =>
            this.work.locked(() =>
              this.actions
                .assessOne(get(args, "ref"), fields)
                .then(() => undefined),
            ),
          ok,
        );
      },
      task_move_many: (args) =>
        run("task_move_many", () => this.work.moveMany(args), changed),
      task_grade_many: (args) =>
        run("task_grade_many", () => this.work.gradeMany(args), changed),
      worklist: () =>
        run("worklist", () => this.worklist.document(), TaskToolTexts.worklist),
      details_read: (args) =>
        run("details_read", () => this.details.read(args)),
      sync_now: () =>
        run("sync_now", () => this.sync.run(), TaskToolTexts.sync),
    };
  }

  /** task_log: the done log for 1 to 92 days (28 unless `days` is a whole number), with the time it was read. */
  private async taskLog(
    args: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const days = PythonData.get(args, "days");
    const whole =
      typeof days === "boolean" ||
      (typeof days === "number" && Number.isInteger(days));
    const now = this.ports.clock.now();
    const result = await this.reads.doneLog(
      Times.localDate(now),
      whole ? days : 28,
    );
    result.fetchedAt = Times.iso(this.ports.clock.now());
    return result;
  }
}
