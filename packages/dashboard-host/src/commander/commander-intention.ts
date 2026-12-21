import { Times } from "../core/times";
import { CommanderRecords } from "./commander-records";
import type { CommanderRequestPorts } from "./commander-requests";
import type { PythonDict } from "./python-values";

/**
 * `commander_intention`: asks Commander to set today's intention. Commander
 * asks the operator for the intention, the virtue and the promises, and
 * confirms the stand-up with the commander plugin's brief. The request
 * carries only the day, so nothing the operator writes passes through here.
 */
export class CommanderIntention {
  /** @param ports Commander, the time and new ids */
  constructor(private readonly ports: CommanderRequestPorts) {}

  /** The ref an intention request for a day carries: `intention:<YYYY-MM-DD>`. */
  static ref(day: string): string {
    return `intention:${day}`;
  }

  /** `commander_intention`: send the request for today, or for the day given. */
  async request(args: PythonDict): Promise<PythonDict> {
    const id = CommanderRecords.requestId(args.id, this.ports.identifiers);
    const at = this.ports.clock.now();
    const day = typeof args.day === "string" ? args.day : Times.localDate(at);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day))
      throw new Error("day must be a date, as YYYY-MM-DD");
    const now = Times.isoZ(at);
    const title = "Set today's intention";
    const ref = CommanderIntention.ref(day);
    const body = {
      id,
      action: "intention",
      client: "All systems",
      title,
      ref,
      day,
      requestedAt: now,
    };
    const answer = await this.ports.commander.request(
      "POST",
      "/requests",
      body,
    );
    const base = {
      id,
      action: "intention",
      state: "received",
      summary: "",
      worker: null,
      updatedAt: now,
    };
    const keep = { ref, title, requestedAt: now, day };
    return { ok: true, request: CommanderRecords.outcome(base, answer, keep) };
  }
}
