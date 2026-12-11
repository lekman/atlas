import { ToolAnswers } from "../../core/tool-answers";
import type { Clock, Log, ToolHandler } from "../../core/types";
import type { HerdrTerminals } from "../terminals";
import type { PromptReader } from "../types";
import { BlockedDetails } from "./blocked-details";
import { HerdrAgents } from "./herdr-agents";
import { HerdrEventWatch } from "./herdr-event-watch";
import { HerdrScreen } from "./herdr-screen";
import { ThreadReader } from "./thread-reader";

/**
 * Herdr's reading tools, which change nothing: `herdr_agents`,
 * `herdr_thread`, `herdr_screen` and `herdr_changes`. One instance serves
 * one host, and holds the event follower `herdr_changes` starts.
 */
export class HerdrReading {
  /** The transcript behind a terminal. */
  readonly threads: ThreadReader;
  /** Why a blocked terminal waits. */
  readonly blocked: BlockedDetails;
  /** Every terminal Herdr knows. */
  readonly agents: HerdrAgents;
  /** A terminal's screen. */
  readonly screen: HerdrScreen;
  /** Herdr's events, followed once the first `herdr_changes` call asks. */
  readonly events: HerdrEventWatch;

  /**
   * @param terminals `hc`, and this computer's name in Herdr
   * @param prompts reads the dialogs on a terminal's screen and in its transcript
   * @param clock the time, and the waits
   * @param log where a failed tool call is written
   */
  constructor(
    terminals: HerdrTerminals,
    prompts: PromptReader,
    clock: Clock,
    private readonly log: Log,
  ) {
    this.threads = new ThreadReader(terminals, clock);
    this.blocked = new BlockedDetails(terminals, prompts, this.threads);
    this.agents = new HerdrAgents(terminals, this.blocked, this.threads, clock);
    this.screen = new HerdrScreen(terminals, clock);
    this.events = new HerdrEventWatch(terminals.hc, clock, log);
  }

  /** The four tools' code, by tool name. A failure is logged and answered with the first 300 characters of its message. */
  handlers(): Record<string, ToolHandler> {
    return {
      herdr_agents: () =>
        ToolAnswers.run("herdr_agents", this.log, () => this.agents.list()),
      herdr_thread: (args) =>
        ToolAnswers.run("herdr_thread", this.log, () =>
          this.threads.read(args),
        ),
      herdr_screen: (args) =>
        ToolAnswers.run("herdr_screen", this.log, () => this.screen.read(args)),
      herdr_changes: (args) =>
        ToolAnswers.run("herdr_changes", this.log, () =>
          this.events.changes(args),
        ),
    };
  }
}
