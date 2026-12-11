import { Parallel } from "../../core/parallel";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import type { BlockedDetails } from "./blocked-details";
import { type JsonObject, PythonValue } from "./python-value";
import { TerminalRecords } from "./terminal-records";
import type { ThreadReader } from "./thread-reader";
import { LAST_SAID_BYTES } from "./types";

/** One terminal to read more of: its address as `hc ls` printed it, and its record. */
type Job = { kind: "blocked" | "done"; address: string; record: JsonObject };

/** Every terminal Herdr knows (`herdr_agents`). */
export class HerdrAgents {
  /**
   * @param terminals `hc`, and this computer's name in Herdr
   * @param blocked why each blocked terminal waits
   * @param threads the transcript behind a finished terminal
   * @param clock the time each listing is stamped with
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly blocked: BlockedDetails,
    private readonly threads: ThreadReader,
    private readonly clock: Clock,
  ) {}

  /**
   * Every terminal Herdr knows on this computer and the machines added to
   * it, with the waiting question for each blocked one and the last message
   * of each finished one. Machines that do not answer are listed with their
   * state.
   */
  async list(): Promise<JsonObject> {
    const got = await this.terminals.json(["ls"]);
    const listing = PythonValue.truthy(got) ? got : {};
    const local = await this.terminals.localMachine();
    const raw = HerdrAgents.objects(PythonValue.get(listing, "terminals"));
    const records = raw.map((terminal) =>
      TerminalRecords.from(terminal, local),
    );
    // `hc get` takes the address as `hc ls` printed it, without this computer's name.
    const jobs: Job[] = [];
    raw.forEach((terminal, i) => {
      const record = records[i] as JsonObject;
      if (record.status === "blocked")
        jobs.push({
          kind: "blocked",
          address: PythonValue.str(terminal.address),
          record,
        });
    });
    // A finished turn can end on something for the reader to do. Its last message says so.
    raw.forEach((terminal, i) => {
      const record = records[i] as JsonObject;
      if (record.status === "done" && PythonValue.truthy(record.agent))
        jobs.push({
          kind: "done",
          address: PythonValue.str(terminal.address),
          record,
        });
    });
    if (jobs.length) await Parallel.map(jobs, 8, (job) => this.readMore(job));
    const machines = HerdrAgents.objects(
      PythonValue.get(listing, "machines"),
    ).map((machine) => ({
      name: machine.name ?? null,
      state: machine.state ?? null,
    }));
    return {
      local: local || null,
      machines,
      terminals: records,
      hiddenFinished: PythonValue.get(listing, "hidden_finished") ?? null,
      fetchedAt: Times.iso(this.clock.now()),
    };
  }

  /** The dicts in `value or []`, as Python's list comprehension over it kept them. */
  private static objects(value: unknown): JsonObject[] {
    const items = PythonValue.truthy(value) ? PythonValue.iterate(value) : [];
    return items.filter((item) => PythonValue.isDict(item));
  }

  /** Adds why a blocked terminal waits, or what a finished one said last, to its record. */
  private async readMore(job: Job): Promise<void> {
    if (job.kind === "blocked") {
      try {
        job.record.blocked = await this.blocked.read(job.address);
      } catch (error) {
        if (!(error instanceof HerdrError)) throw error;
        job.record.blocked = {
          kind: null,
          message: null,
          error: error.message,
        };
      }
      return;
    }
    let said: unknown = null;
    try {
      said = TerminalRecords.lastSaid(
        await this.threads.read({
          address: job.address,
          limit: 20,
          maxBytes: LAST_SAID_BYTES,
        }),
      );
    } catch (error) {
      if (!(error instanceof HerdrError)) throw error;
    }
    job.record.lastSaid = said;
  }
}
