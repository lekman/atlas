import type { TaskDatabase } from "../core/types";
import { PythonText } from "../core/python-text";
import { ToolAnswers } from "../core/tool-answers";
import { type PythonDict, PythonValues } from "./python-values";

/** The task a Waiting on you answer was for. */
export class AnsweredTask {
  /**
   * Unblocks a task once its ask is answered, so it leaves Waiting on you.
   * A stale revision is read again once. A warning, or null.
   */
  static async clear(
    tasks: TaskDatabase,
    taskId: string,
    id: string,
    said: string,
  ): Promise<string | null> {
    const configuration = await tasks.configuration();
    if (configuration === null)
      return "answer sent, but the task stays blocked: tasks.json isn't set up";
    const note = PythonText.cut(
      PythonText.squash(`Tobias answered ${id}: ${said}`),
      160,
    );
    for (const attempt of [1, 2]) {
      try {
        const got = await tasks.call(configuration, "task_get", {
          id: taskId,
        });
        const current = PythonValues.truthy(got) ? got : {};
        if (!PythonValues.truthy(PythonValues.get(current, "blocked")))
          return null;
        const owner = current as PythonDict;
        const force =
          PythonValues.truthy(owner.claim) ||
          PythonValues.truthy(owner.claimedBy)
            ? { force: true }
            : {};
        await tasks.call(configuration, "task_update", {
          by: PythonValues.truthy(configuration.by)
            ? configuration.by
            : "Dashboard",
          id: taskId,
          revision: PythonValues.item(owner, "revision"),
          blocked: false,
          blockedOn: null,
          note,
          ...force,
        });
        return null;
      } catch (error) {
        const message = ToolAnswers.message(error);
        if (attempt === 2 || !message.toLowerCase().includes("revision"))
          return `answer sent, but the task stays blocked: ${PythonText.cut(message, 120)}`;
      }
    }
    return null;
  }
}
