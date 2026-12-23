import type { TaskDatabase, TasksConfiguration } from "../core/types";
import type { DetailsIndex } from "./details-index";
import { PythonData } from "./python-data";
import { TaskItems } from "./task-items";

/** The database's status as the worklist names it. */
export type DatabaseStatus = { ok: true; clients: unknown[] };

/** tasks_source.py's reads: `items`, `done_log` and `customers`. */
export class TaskReads {
  /**
   * @param database the task database
   * @param details the details pages' index, for each item's page
   */
  constructor(
    private readonly database: TaskDatabase,
    private readonly details: DetailsIndex,
  ) {}

  /** Every configured client's items in the page's shape, and the database's status. */
  async items(
    today: string,
  ): Promise<[Record<string, unknown>[], DatabaseStatus]> {
    const configuration = await this.database.configuration();
    if (configuration === null) return [[], { ok: true, clients: [] }];
    const out: Record<string, unknown>[] = [];
    let order = 100000; // after Dashboard.md's own order numbers
    const clients = PythonData.entries(configuration.clients);
    for (const [clientId, customer] of clients) {
      // An agent's to-do for the operator is a question, so it is not listed as work.
      const questions = await this.questionRefs(configuration, clientId);
      for (const states of [null, ["done"]]) {
        const args: Record<string, unknown> = { clientId, limit: 200 };
        if (states) args.states = states;
        for (const task of await this.search(configuration, args)) {
          if (states && PythonData.get(task, "doneOn") !== today) continue; // only today's done items
          if (questions.has(TaskItems.ref(task))) continue;
          order += 1;
          const details = await this.details.path(
            PythonData.get(task, "detailsId"),
          );
          out.push(TaskItems.item(task, customer, today, order, details));
        }
      }
    }
    return [
      out,
      { ok: true, clients: clients.map(([, customer]) => customer) },
    ];
  }

  /** The items finished in the last `days` days (1 to 92), newest first, for the Log. */
  async doneLog(
    today: string,
    days: unknown = 28,
  ): Promise<Record<string, unknown>> {
    const configuration = await this.database.configuration();
    if (configuration === null) return { items: [], days };
    const span = Math.max(1, Math.min(Number(days), 92));
    const since = new Date(`${today}T00:00:00Z`);
    since.setUTCDate(since.getUTCDate() - (span - 1));
    const from = since.toISOString().slice(0, 10);
    const out: Record<string, unknown>[] = [];
    for (const [clientId, customer] of PythonData.entries(
      configuration.clients,
    )) {
      const questions = await this.questionRefs(configuration, clientId);
      for (const task of await this.search(configuration, {
        clientId,
        limit: 200,
        states: ["done"],
      })) {
        const done = PythonData.get(task, "doneOn");
        if (typeof done !== "string" || done < from) continue;
        out.push({
          ref: TaskItems.ref(task),
          title: PythonData.or(PythonData.get(task, "title"), "(no title)"),
          customer,
          doneOn: done,
          key: PythonData.get(task, "trackerKey"),
          link: TaskItems.link(PythonData.get(task, "trackerUrl")),
          effort: PythonData.get(task, "effort"),
          value: PythonData.get(task, "businessValue"),
          quadrant: PythonData.get(task, "quadrant"),
          pullRequests: PythonData.get(task, "pullRequests"),
          question: questions.has(TaskItems.ref(task)),
        });
      }
    }
    out.sort((a, b) =>
      (b.doneOn as string) < (a.doneOn as string)
        ? -1
        : (b.doneOn as string) > (a.doneOn as string)
          ? 1
          : 0,
    );
    return { items: out, days, since: from };
  }

  /**
   * The refs of one client's tasks, open or done, that are questions: to-dos
   * an agent raised for the operator, whose summary starts "A to-do for".
   * The search does not return summaries, so it asks for that text.
   */
  private async questionRefs(
    configuration: TasksConfiguration,
    clientId: string,
  ): Promise<Set<string>> {
    const found = await this.search(configuration, {
      clientId,
      limit: 200,
      states: ["todo", "doing", "review", "approved", "merged", "done"],
      text: "A to-do for",
    });
    return new Set(found.map((task) => TaskItems.ref(task)));
  }

  /** The customer keys the database holds, whose Dashboard.md groups it replaces. */
  async customers(): Promise<Set<unknown>> {
    const configuration = await this.database.configuration();
    return configuration
      ? new Set(
          Object.values(
            PythonData.entries(configuration.clients).map(([, value]) => value),
          ),
        )
      : new Set();
  }

  /** `(res or {}).get("items", [])` of one task_search. */
  private async search(
    configuration: TasksConfiguration,
    args: Record<string, unknown>,
  ): Promise<unknown[]> {
    const result = await this.database.call(configuration, "task_search", args);
    return PythonData.iterate(
      PythonData.get(PythonData.or(result, {}), "items", []),
    );
  }
}
