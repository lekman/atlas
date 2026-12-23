import { TaskItems } from "./task-items";

/** One task_search: its arguments in, its items out. */
export type TaskSearch = (args: Record<string, unknown>) => Promise<unknown[]>;

/** Which of a client's tasks are questions, not work. */
export class QuestionRefs {
  /**
   * The refs of one client's tasks that are questions: to-dos an agent
   * raised for the operator, whose summary starts "A to-do for". Open ones
   * at any date, and done or dropped ones scheduled in the last two weeks,
   * so today's closed questions are found however many older ones there
   * are. The search returns no summaries, so it asks for that text.
   */
  static async of(
    search: TaskSearch,
    clientId: string,
    today: string,
  ): Promise<Set<string>> {
    const since = new Date(`${today}T00:00:00Z`);
    since.setUTCDate(since.getUTCDate() - 14);
    const ask = { clientId, limit: 200, text: "A to-do for" };
    const found = [
      ...(await search(ask)),
      ...(await search({
        ...ask,
        states: ["done", "dropped"],
        scheduledFrom: since.toISOString().slice(0, 10),
      })),
    ];
    return new Set(found.map((task) => TaskItems.ref(task)));
  }
}
