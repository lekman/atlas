// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import { CommanderRecords } from "./commander-records";
import type {
  CommanderRequestPorts,
  CommanderRequests,
} from "./commander-requests";
import { type PythonDict, PythonValues } from "./python-values";

/** A tracker key in each tracker's form, with Python's word characters and digits. */
const TRACKERS: Record<string, RegExp> = {
  monday: /^[A-Z][A-Z0-9]+-\p{Nd}{3,20}\n?$/u,
  jira: /^[A-Z][A-Z0-9]+-\p{Nd}+\n?$/u,
  github: /^[\p{L}\p{N}_.-]+\/[\p{L}\p{N}_.-]+#\p{Nd}+\n?$|^#\p{Nd}+\n?$/u,
};

/**
 * `commander_plan`: asks Commander to plan a tracker item that has no task
 * yet, or a worklist item by its ref.
 */
export class CommanderPlans {
  /**
   * @param ports Commander, the worklist, the client names, the time and new ids
   * @param requests plans a worklist item when `commander_plan` has a ref
   */
  constructor(
    private readonly ports: CommanderRequestPorts,
    private readonly requests: CommanderRequests,
  ) {}

  /** `commander_plan`: route a tracker item to an agent, or plan a worklist item by its ref. */
  async plan(args: PythonDict): Promise<PythonDict> {
    if (PythonValues.truthy(args.ref)) return this.requests.planItem(args);
    const system = PythonValues.text(args.system);
    const key = PythonValues.text(args.key);
    const pattern = Object.hasOwn(TRACKERS, system)
      ? TRACKERS[system]
      : undefined;
    if (!pattern?.test(key))
      throw new Error(
        "system must be monday, jira or github, with a key in that tracker's form",
      );
    const customer = PythonValues.text(args.customer);
    const names = (await this.ports.configuration.clients()).names;
    if (!Object.hasOwn(names, customer)) throw new Error("unknown client");
    const url = PythonValues.text(args.url);
    if (url && !url.startsWith("https://"))
      throw new Error("url must be https");
    const id = CommanderRecords.requestId(args.id, this.ports.identifiers);
    const now = Times.isoZ(this.ports.clock.now());
    const title = CommanderRecords.clean(args.title, 300);
    const ref = `${system}:${key}`;
    const source = {
      system,
      key,
      url: url || null,
      status: PythonText.cut(PythonValues.text(args.status), 60) || null,
      priority: PythonText.cut(PythonValues.text(args.priority), 30) || null,
    };
    const body = {
      id,
      action: "plan",
      client: names[customer],
      title,
      key,
      link: url || null,
      ref,
      requestedAt: now,
      source,
    };
    const answer = await this.ports.commander.request(
      "POST",
      "/requests",
      body,
    );
    const base = {
      id,
      action: "plan",
      state: "received",
      summary: "",
      worker: null,
      updatedAt: now,
    };
    const request = CommanderRecords.outcome(base, answer, {
      ref,
      title,
      requestedAt: now,
    });
    return { ok: true, request };
  }
}
