import { PythonText } from "../../core/python-text";
import { ToolAnswers } from "../../core/tool-answers";
import type { TasksConfiguration } from "../../core/types";
import { CommanderRecords } from "../commander-records";
import type { CommanderRequests } from "../commander-requests";
import { type PythonDict, PythonValues } from "../python-values";
import type { CommanderToolPorts } from "../types";
import { AtlasQuestions } from "./atlas-questions";
import { BlockedTasks } from "./blocked-tasks";
import { CommanderAsks } from "./commander-asks";
import { WaitingAge } from "./waiting-age";
import { WaitingRules } from "./waiting-rules";

/** The ports the waiting list reads. */
export type WaitingPorts = Pick<
  CommanderToolPorts,
  "commander" | "atlas" | "tasks" | "clock"
>;

/**
 * `waiting_on_you`: questions and decisions that wait on Tobias, from the
 * task database, Commander and the Atlas server. Read-only. Each source
 * that fails adds a line to `errors`, and the others still show. An ask
 * waiting more than seven days comes marked `stale` (see WaitingAge).
 */
export class WaitingOnYou {
  private readonly blocked: BlockedTasks;

  /**
   * @param ports Commander, the Atlas server and the task database
   * @param requests reads Commander's requests, cleaned
   */
  constructor(
    private readonly ports: WaitingPorts,
    private readonly requests: CommanderRequests,
  ) {
    this.blocked = new BlockedTasks(ports.tasks);
  }

  /** {items, errors}, the items oldest first. */
  async list(): Promise<PythonDict> {
    const configuration = await this.ports.tasks.configuration();
    const items: PythonDict[] = [];
    const errors: string[] = [];
    const attempt = async (label: string, work: () => Promise<unknown>) => {
      try {
        await work();
      } catch (error) {
        errors.push(
          `${label}: ${PythonText.cut(ToolAnswers.message(error), 120)}`,
        );
      }
    };
    let answered = new Map<string, string>();
    await attempt("answers", async () => {
      const raw = await this.ports.commander.request("GET", "/requests");
      answered = CommanderAsks.answered(CommanderRecords.rows(raw));
    });
    if (configuration)
      for (const [clientId, customer] of Object.entries(configuration.clients))
        await attempt(clientId, () =>
          this.blocked.list(configuration, clientId, customer, answered, items),
        );
    const asked = items.map((item) => WaitingRules.words(item.ask as string));
    await attempt("commander", async () => {
      const { items: requests } = await this.requests.requests({});
      items.push(...CommanderAsks.requests(requests as PythonDict[], asked));
    });
    await attempt("questions", async () => {
      items.push(
        ...CommanderAsks.questions(
          await this.ports.commander.request("GET", "/questions"),
        ),
      );
    });
    await attempt("atlas", async () => {
      const rows = await this.ports.atlas.openQuestions();
      items.push(
        ...AtlasQuestions.items(rows, WaitingOnYou.clients(configuration)),
      );
    });
    items.sort((a, b) => WaitingOnYou.order(a, b));
    WaitingAge.mark(items, this.ports.clock.now());
    return { items, errors };
  }

  /** `(conf or {}).get("clients") or {}`. */
  private static clients(
    configuration: TasksConfiguration | null,
  ): Record<string, unknown> {
    const clients = PythonValues.either(configuration?.clients, {});
    return PythonValues.isDict(clients) ? clients : {};
  }

  /** Python's stable sort by `since or ""`. */
  private static order(a: PythonDict, b: PythonDict): number {
    const left = PythonValues.text(a.since);
    const right = PythonValues.text(b.since);
    return left < right ? -1 : left > right ? 1 : 0;
  }
}
