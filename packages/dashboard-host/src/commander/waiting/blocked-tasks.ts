import { PythonText } from "../../core/python-text";
import type { TaskDatabase, TasksConfiguration } from "../../core/types";
import { CommanderRecords } from "../commander-records";
import { type PythonDict, PythonValues } from "../python-values";
import { CommanderAsks } from "./commander-asks";
import { WaitingRules } from "./waiting-rules";

/**
 * Blocked tasks that wait on Tobias: their waitingFor starts with his name,
 * and he has not answered them since they were blocked.
 */
export class BlockedTasks {
  /** @param tasks the task database */
  constructor(private readonly tasks: TaskDatabase) {}

  /**
   * One client's blocked tasks that wait on Tobias, in the waiting list's
   * shape, added to `items` one by one, so those read before a failure stay.
   * @param answered the latest day he answered each task ref
   */
  async list(
    configuration: TasksConfiguration,
    clientId: string,
    customer: string,
    answered: Map<string, string>,
    items: PythonDict[],
  ): Promise<void> {
    const call = (tool: string, args: PythonDict) =>
      this.tasks.call(configuration, tool, args);
    const found = await call("task_search", {
      clientId,
      blocked: true,
      limit: 200,
    });
    for (const summary of BlockedTasks.rows(found)) {
      const taskId = PythonValues.item(summary, "id");
      const full = PythonValues.either(
        await call("task_get", { id: taskId }),
        {},
      );
      const blocked = PythonValues.either(
        PythonValues.get(full, "blockedOn"),
        {},
      );
      const ask = PythonText.squash(
        PythonValues.text(PythonValues.get(blocked, "waitingFor")),
      );
      const since = PythonText.cut(
        PythonValues.text(PythonValues.get(blocked, "since")),
        10,
      );
      const ref = BlockedTasks.ref(taskId);
      const asked = PythonText.cut(ask, 300);
      const last =
        answered.get(CommanderAsks.key(ref, asked)) ?? answered.get(ref) ?? "";
      if (!WaitingRules.waitsOnMe(ask) || (last && since && last >= since))
        continue;
      items.push(BlockedTasks.item(ref, customer, asked, full, summary));
    }
  }

  /**
   * One blocked task in the waiting list's shape. A task that waits on
   * Tobias to act, not to answer, is marked `act`.
   */
  static item(
    ref: string,
    customer: string,
    ask: string,
    full: unknown,
    summary: unknown,
  ): PythonDict {
    const blocked = PythonValues.either(
      PythonValues.get(full, "blockedOn"),
      {},
    );
    return {
      kind: "task",
      ref,
      customer,
      title: PythonValues.either(
        PythonValues.get(full, "title"),
        PythonValues.get(summary, "title"),
      ),
      ask,
      ...(WaitingRules.isAction(ask) ? { act: true } : {}),
      reason:
        CommanderRecords.clean(PythonValues.get(blocked, "reason"), 300) ||
        null,
      detail:
        CommanderRecords.clean(PythonValues.get(full, "summary"), 1000) || null,
      since: PythonValues.get(blocked, "since"),
    };
  }

  /** `(found or {}).get("items", [])`, iterated. */
  static rows(found: unknown): unknown[] {
    const listed = PythonValues.either(found, {});
    PythonValues.get(listed, "items");
    const rows = listed as PythonDict;
    return Object.hasOwn(rows, "items")
      ? PythonValues.iterate(rows.items ?? null)
      : [];
  }

  /** `"db:" + id`, with Python's refusal to add a string and anything else. */
  static ref(taskId: unknown): string {
    if (typeof taskId !== "string")
      throw new Error(
        `can only concatenate str (not "${PythonValues.typeName(taskId)}") to str`,
      );
    return `db:${taskId}`;
  }
}
