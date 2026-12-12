import { PythonText } from "../../core/python-text";
import type { TaskDatabase } from "../../core/types";
import { CommanderRecords } from "../commander-records";
import { type PythonDict, PythonValues } from "../python-values";

/** The standard nudge, sent when a message asks for one and has no text. */
const NUDGE =
  "Nudge from Tobias, sent from Atlas: what's your status? If you have agreed work waiting, carry on " +
  "with it (/planner:next); if you're blocked, say on what.";

/** Two tools the tasks server answers: each host's stats, and a message to an agent session. */
export class TaskDatabaseTools {
  /** The nudge `agent_message` sends with nudge true and no text. */
  static readonly NUDGE = NUDGE;

  /** @param tasks the task database */
  constructor(private readonly tasks: TaskDatabase) {}

  /** `host_stats`: host_stat_list, with each host's client as the page's customer key. */
  async hostStats(args: PythonDict): Promise<unknown> {
    const configuration = await this.tasks.configuration();
    if (configuration === null)
      throw new Error("tasks.json isn't in _Dashboard Sync");
    const query: PythonDict = {};
    for (const key of ["host", "from", "to"]) {
      const value = PythonValues.text(args[key]);
      if (!value) continue;
      if (key !== "host" && !CommanderRecords.ISO.test(value))
        throw new Error(`${key} must be an ISO time`);
      query[key] = value;
    }
    const result = await this.tasks.call(
      configuration,
      "host_stat_list",
      query,
    );
    for (const host of PythonValues.items(PythonValues.get(result, "hosts"))) {
      if (!PythonValues.isDict(host))
        throw new Error(
          `'${PythonValues.typeName(host)}' object has no attribute 'get'`,
        );
      const clientId = PythonValues.get(host, "clientId");
      host.customer =
        typeof clientId === "string" &&
        Object.hasOwn(configuration.clients, clientId)
          ? configuration.clients[clientId]
          : "other";
    }
    return result;
  }

  /**
   * `agent_message`: a message to an agent session by name, through the
   * tasks server's relay, as Commander sends one. With nudge true and no
   * text, the standard nudge.
   */
  async agentMessage(args: PythonDict): Promise<PythonDict> {
    const configuration = await this.tasks.configuration();
    if (configuration === null) throw new Error("tasks.json isn't set up");
    const to = PythonText.cut(PythonText.strip(PythonValues.text(args.to)), 96);
    const client = PythonText.cut(
      PythonText.strip(PythonValues.text(args.clientId)),
      128,
    );
    const text =
      PythonText.cut(PythonText.strip(PythonValues.text(args.text)), 4000) ||
      (PythonValues.truthy(args.nudge) ? NUDGE : "");
    if (!to || !client || !text)
      throw new Error("a message needs to, clientId and text (or nudge)");
    const sent = await this.tasks.call(configuration, "message_send", {
      by: PythonValues.truthy(configuration.by)
        ? configuration.by
        : "Dashboard",
      to,
      clientId: client,
      text,
    });
    return {
      sent: true,
      to,
      nudge: PythonValues.truthy(args.nudge) && !PythonValues.truthy(args.text),
      id: PythonValues.isDict(sent) ? PythonValues.get(sent, "id") : null,
    };
  }
}
