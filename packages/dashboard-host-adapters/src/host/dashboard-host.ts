import {
  AnsweringTools,
  type Clock,
  HerdrCommandsAndUploads,
  HerdrReading,
  HerdrTerminals,
  type Log,
  ToolDispatch,
  type ToolHandler,
  ToolList,
} from "@atlas/dashboard-host";
import {
  type CommanderSettings,
  CommanderToolsAdapter,
} from "../commander/commander-tools-adapter";
import { StandardErrorLog } from "../core/standard-error-log";
import { SystemClock } from "../core/system-clock";
import { type HcSettings, ProcessHc } from "../herdr/process-hc";
import {
  type TaskToolSettings,
  TaskToolsAdapter,
} from "../tasks/task-tools-adapter";
import type { ServedTools } from "./types";

/** Everything the host's tools run with, from the caller: the stdio entry reads it from the environment, a server gives its own. */
export interface DashboardHostSettings {
  /** hc's path, and the environment hc runs in. */
  hc: HcSettings;
  /** The configuration folder, the vault and the sync's commands. */
  tasks: TaskToolSettings;
  /** Relay mode, gh's PATH, the finance pack's configuration and the release check's Python. */
  commander: CommanderSettings;
}

/**
 * The dashboard host as a library: all 35 tools, built on the real
 * systems from the settings given, with no state outside the instance it
 * returns. The stdio entry serves it over MCP; a server can mount the same
 * list and call beside its own routes.
 */
export class DashboardHost {
  /** The tools to list and the call that runs one, for one host. */
  static create(
    settings: DashboardHostSettings,
    shared: { clock?: Clock; log?: Log } = {},
  ): ServedTools {
    const handlers = DashboardHost.handlers(settings, shared);
    const relayOnly = settings.commander.relayOnly;
    const dispatch = new ToolDispatch(handlers, relayOnly);
    return {
      list: ToolList.offered(relayOnly),
      call: (name, args) => dispatch.call(name, args),
    };
  }

  /** Each tool's code by its name. */
  static handlers(
    settings: DashboardHostSettings,
    shared: { clock?: Clock; log?: Log } = {},
  ): Record<string, ToolHandler> {
    const clock = shared.clock ?? new SystemClock();
    const log = shared.log ?? new StandardErrorLog();
    const terminals = new HerdrTerminals(new ProcessHc(settings.hc));
    const answering = new AnsweringTools(terminals, clock, log);
    const reading = new HerdrReading(terminals, answering.reader, clock, log);
    const files = new HerdrCommandsAndUploads(terminals, clock, log);
    const tasks = TaskToolsAdapter.create(settings.tasks, { clock, log });
    const commander = CommanderToolsAdapter.create(settings.commander, {
      tasks: tasks.database,
      worklist: tasks.worklist,
      configuration: tasks.configuration,
      clock,
      log,
    });
    return {
      ...reading.handlers(),
      ...answering.handlers(),
      ...files.handlers(),
      ...tasks.tools.handlers(),
      ...commander.handlers(),
    };
  }
}
