import { Times } from "../core/times";
import { CommanderRecords } from "./commander-records";
import { type PythonDict, PythonValues } from "./python-values";
import { RelayItems } from "./relay-items";
import type { CommanderToolPorts } from "./types";

/** The ports sending a worklist item to Commander needs. */
export type CommanderRequestPorts = Pick<
  CommanderToolPorts,
  | "commander"
  | "identifiers"
  | "worklist"
  | "configuration"
  | "clock"
  | "relayOnly"
>;

/**
 * Worklist items sent to Commander (`commander_send`, and `commander_plan`
 * with a ref), and Commander's requests read back (`commander_requests`).
 */
export class CommanderRequests {
  /** @param ports Commander, the worklist, the client names, the time and new ids. */
  constructor(private readonly ports: CommanderRequestPorts) {}

  /** `commander_send`: ask Commander for an item's status, or to execute it. */
  async send(args: PythonDict): Promise<PythonDict> {
    const action = args.action ?? null;
    const ref = PythonValues.text(args.ref);
    if (action !== "status" && action !== "execute")
      throw new Error("action must be status or execute");
    const id = CommanderRecords.requestId(args.id, this.ports.identifiers);
    const item = await this.item(args, ref);
    if (item === null)
      throw new Error(
        "that item isn't in Dashboard.md as synced; it may have been edited. Refresh and try again",
      );
    if (PythonValues.truthy(item.done))
      throw new Error("that item is already ticked in Dashboard.md");
    return this.post(id, action, item, ref, {});
  }

  /** `commander_plan` with a ref: plan a worklist item that has no details page. */
  async planItem(args: PythonDict): Promise<PythonDict> {
    const ref = PythonValues.text(args.ref);
    const id = CommanderRecords.requestId(args.id, this.ports.identifiers);
    const item = await this.item(args, ref);
    if (item === null)
      throw new Error(
        "that item isn't in the worklist as synced; it may have changed. Refresh and try again",
      );
    if (PythonValues.truthy(item.done))
      throw new Error("that item is already done");
    if (PythonValues.truthy(item.details))
      throw new Error("that item already has a details page");
    return this.post(id, "plan", item, ref, { source: null });
  }

  /** `commander_requests`: Commander's requests, cleaned, since an ISO time when given. */
  async requests(args: PythonDict): Promise<PythonDict> {
    const since = PythonValues.text(args.since);
    if (since && !CommanderRecords.ISO.test(since))
      throw new Error("since must be an ISO time");
    const query = since ? `?since=${CommanderRequests.quote(since)}` : "";
    const answer = await this.ports.commander.request(
      "GET",
      `/requests${query}`,
    );
    const items = CommanderRecords.rows(answer)
      .map((row) => CommanderRecords.record(row))
      .filter((row) => row !== null);
    return { items };
  }

  /** Python's `urllib.parse.quote`: everything but letters, digits, "_.-~" and "/" escaped. */
  static quote(text: string): string {
    return encodeURIComponent(text)
      .replace(/%2F/g, "/")
      .replace(
        /[!'()*]/g,
        (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
      );
  }

  /** The item: as a relay was given it, or as the worklist has it now; null when it is not there. */
  private async item(
    args: PythonDict,
    ref: string,
  ): Promise<PythonDict | null> {
    if (this.ports.relayOnly) {
      const names = (await this.ports.configuration.clients()).names;
      return RelayItems.of(args.item ?? null, names);
    }
    const document = await this.ports.worklist.document();
    const found = document.items.find(
      (i) => i.ref === ref && !PythonValues.truthy(i.meeting),
    );
    return found ?? null;
  }

  private async post(
    id: string,
    action: string,
    item: PythonDict,
    ref: string,
    extra: PythonDict,
  ): Promise<PythonDict> {
    const now = Times.isoZ(this.ports.clock.now());
    const names = (await this.ports.configuration.clients()).names;
    const field = (key: string) =>
      Object.hasOwn(item, key) ? (item[key] ?? null) : null;
    const customer = field("customer");
    const client =
      typeof customer === "string" && Object.hasOwn(names, customer)
        ? names[customer]
        : "Other";
    const body = {
      id,
      action,
      client,
      title: field("title"),
      key: field("key"),
      link: field("link"),
      band: field("band"),
      day: field("day"),
      ref,
      requestedAt: now,
      ...extra,
    };
    const answer = await this.ports.commander.request(
      "POST",
      "/requests",
      body,
    );
    const base = {
      id,
      action,
      state: "received",
      summary: "",
      worker: null,
      updatedAt: now,
    };
    const keep = { ref, title: field("title"), requestedAt: now };
    return { ok: true, request: CommanderRecords.outcome(base, answer, keep) };
  }
}
