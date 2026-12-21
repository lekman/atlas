import { PythonJson } from "../core/python-json";
import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import { ToolAnswers } from "../core/tool-answers";
import type { ToolAnswer, ToolHandler } from "../core/types";
import { AtlasEvents } from "./atlas/atlas-events";
import { AtlasReads } from "./atlas/atlas-reads";
import { PullRequestRead } from "./atlas/pull-request-read";
import { TaskDatabaseTools } from "./atlas/task-database-tools";
import { AtlasAnswers } from "./atlas-answers";
import { CommanderAnswers } from "./commander-answers";
import { CommanderIntention } from "./commander-intention";
import { CommanderPlans } from "./commander-plans";
import { CommanderRequests } from "./commander-requests";
import { CommanderTriage } from "./commander-triage";
import { FinanceReader } from "./finance/finance-reader";
import { TaskPulls } from "./pulls/task-pulls";
import type { PythonDict } from "./python-values";
import { ReleaseStatus } from "./release/release-status";
import type { CommanderToolPorts } from "./types";
import { WaitingOnYou } from "./waiting/waiting-on-you";

/**
 * The 27 tools for Commander, the Atlas server, pull requests, the release
 * check and the finance pack, answered as the Python host's `handle()`
 * answered them. Holds its caches (release report, pull requests) for its
 * own lifetime, so two hosts in one process never share one.
 */
export class CommanderTools {
  private readonly requests: CommanderRequests;
  private readonly plans: CommanderPlans;
  private readonly triage: CommanderTriage;
  private readonly intention: CommanderIntention;
  private readonly answers: CommanderAnswers;
  private readonly waiting: WaitingOnYou;
  private readonly reads: AtlasReads;
  private readonly events: AtlasEvents;
  private readonly database: TaskDatabaseTools;
  private readonly pulls: TaskPulls;
  private readonly release: ReleaseStatus;
  private readonly finance: FinanceReader;

  /** @param ports every system the tools reach, the time, the log, and whether this host only relays */
  constructor(private readonly ports: CommanderToolPorts) {
    this.requests = new CommanderRequests(ports);
    this.plans = new CommanderPlans(ports, this.requests);
    this.triage = new CommanderTriage(ports);
    this.intention = new CommanderIntention(ports);
    this.answers = new CommanderAnswers(
      ports,
      new AtlasAnswers(ports.atlas, ports.clock),
    );
    this.waiting = new WaitingOnYou(ports, this.requests);
    this.reads = new AtlasReads(ports);
    this.events = new AtlasEvents((path) => ports.atlas.get(path), ports.clock);
    this.database = new TaskDatabaseTools(ports.tasks);
    this.pulls = new TaskPulls(ports.github, ports.configuration, ports.clock);
    this.release = new ReleaseStatus(ports.release, ports.clock);
    this.finance = new FinanceReader(ports.finance);
  }

  /** Each tool's handler, by the tool's name. */
  handlers(): Record<string, ToolHandler> {
    const plain =
      (
        name: string,
        work: (args: PythonDict) => Promise<unknown>,
      ): ToolHandler =>
      (args) =>
        ToolAnswers.run(name, this.ports.log, () => work(args));
    return {
      ...Object.fromEntries(
        Object.entries(this.commanderWork()).map(([n, w]) => [n, plain(n, w)]),
      ),
      waiting_on_you: plain("waiting_on_you", () => this.waiting.list()),
      task_prs: plain("task_prs", (args) => this.pulls.pulls(args)),
      host_stats: plain("host_stats", (args) => this.database.hostStats(args)),
      host_network: plain("host_network", () => this.reads.hostNetwork()),
      agents: plain("agents", () => this.reads.agents()),
      agent_message: plain("agent_message", (args) =>
        this.database.agentMessage(args),
      ),
      agent_feed: plain("agent_feed", (args) => this.reads.agentFeed(args)),
      atlas_map: plain("atlas_map", () => this.reads.map()),
      atlas_day: plain("atlas_day", () => this.reads.day()),
      pull_request: plain("pull_request", (args) =>
        PullRequestRead.read(this.ports.atlas, args),
      ),
      atlas_events: (args) =>
        ToolAnswers.run(
          "atlas_events",
          this.ports.log,
          () => this.events.events(args),
          (result: { events: unknown[]; last: unknown }) =>
            PythonJson.dumps({
              events: result.events.length,
              last: result.last,
            }),
        ),
      admin_pack: () => this.adminPack(),
      release_status: () => this.releaseStatus(),
    };
  }

  /** The tools that send a request to Commander, or read its requests back, by name. */
  private commanderWork(): Record<
    string,
    (args: PythonDict) => Promise<unknown>
  > {
    return {
      commander_send: (args) => this.requests.send(args),
      commander_requests: (args) => this.requests.requests(args),
      commander_plan: (args) => this.plans.plan(args),
      commander_answer: (args) => this.answers.answer(args),
      commander_triage: (args) => this.triage.request(args),
      commander_intention: (args) => this.intention.request(args),
    };
  }

  /** The finance pack. A failure logs only the error's kind, so no money reaches the log. */
  private async adminPack(): Promise<ToolAnswer> {
    let result: PythonDict;
    try {
      result = await this.finance.read(Times.localDate(this.ports.clock.now()));
    } catch (error) {
      const kind = error instanceof Error ? error.name : typeof error;
      this.ports.log.write("admin_pack", "failed:", kind);
      return ToolAnswers.failed("the finance pack couldn't be read");
    }
    const found = result.pack ? "a pack" : "no pack";
    return ToolAnswers.ok(result, PythonJson.dumps({ found }));
  }

  /** The release report; a failure answers "Release check failed: <message>". */
  private async releaseStatus(): Promise<ToolAnswer> {
    let report: PythonDict;
    try {
      report = await this.release.report();
    } catch (error) {
      const message = ToolAnswers.message(error);
      this.ports.log.write("release_status failed:", message);
      return ToolAnswers.failed(
        `Release check failed: ${PythonText.cut(message, 300)}`,
      );
    }
    return ToolAnswers.ok(report);
  }
}
