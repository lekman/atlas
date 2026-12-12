import { Times } from "../core/times";
import { CommanderRecords } from "./commander-records";
import type { CommanderRequestPorts } from "./commander-requests";
import { type PythonDict, PythonValues } from "./python-values";

/** `commander_triage`: one request for a value and an effort for every ungraded task. */
export class CommanderTriage {
  /** @param ports Commander, the worklist, the client names, the time and new ids */
  constructor(private readonly ports: CommanderRequestPorts) {}

  /** `commander_triage`: ask Commander for a value and an effort for each open, ungraded task. */
  async request(args: PythonDict): Promise<PythonDict> {
    if (this.ports.relayOnly)
      throw new Error(
        "triage needs the dashboard host on a Mac, with the task database",
      );
    const id = CommanderRecords.requestId(args.id, this.ports.identifiers);
    const document = await this.ports.worklist.document();
    const names = (await this.ports.configuration.clients()).names;
    const items = document.items
      .filter(
        (i) =>
          PythonValues.text(i.ref).startsWith("db:") &&
          !PythonValues.truthy(i.done) &&
          !PythonValues.truthy(i.meeting) &&
          !PythonValues.text(i.quadrant).startsWith("Q"),
      )
      .slice(0, 80)
      .map((i) => CommanderTriage.item(i, names));
    if (!items.length)
      throw new Error(
        "nothing to triage: every open task has a value and an effort",
      );
    const now = Times.isoZ(this.ports.clock.now());
    const title = `Triage ${items.length} ungraded task${items.length !== 1 ? "s" : ""}`;
    const ref = CommanderRecords.TRIAGE_REF;
    const body = {
      id,
      action: "triage",
      client: "All systems",
      title,
      ref,
      items,
      requestedAt: now,
    };
    const answer = await this.ports.commander.request(
      "POST",
      "/requests",
      body,
    );
    const base = {
      id,
      action: "triage",
      state: "received",
      summary: "",
      worker: null,
      updatedAt: now,
    };
    const keep = { ref, title, requestedAt: now, count: items.length };
    return { ok: true, request: CommanderRecords.outcome(base, answer, keep) };
  }

  /** One task as triage sends it, with its client's name. */
  static item(item: PythonDict, names: Record<string, string>): PythonDict {
    const field = (key: string) =>
      Object.hasOwn(item, key) ? (item[key] ?? null) : null;
    const customer = field("customer");
    return {
      ref: item.ref,
      title: field("title"),
      customer:
        typeof customer === "string" && Object.hasOwn(names, customer)
          ? names[customer]
          : customer,
      key: field("key"),
      details: field("details"),
    };
  }
}
