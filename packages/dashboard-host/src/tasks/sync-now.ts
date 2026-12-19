import { PythonText } from "../core/python-text";
import { ToolAnswers } from "../core/tool-answers";
import type { Configuration, Log, WorklistSource } from "../core/types";
import { Mise } from "./mise";
import type { MiseLookup, SyncProcesses, SyncScriptPaths } from "./types";

/** One part of the sync: its document, or why there is none. */
export type SyncPart =
  | { ok: true; doc: unknown }
  | { ok: false; error: string };

/** What the Refresh sync needs. */
export interface SyncPorts {
  worklist: WorklistSource;
  processes: SyncProcesses;
  configuration: Configuration;
  mise: MiseLookup;
  scripts: SyncScriptPaths;
  log: Log;
}

/**
 * dashboard_mcp.py's `sync_now` (the page's Refresh button): the worklist,
 * then the calendar and Jira scripts side by side in a temporary folder.
 * One sync runs at a time; a second is refused while it runs.
 */
export class SyncNow {
  private running = false;

  /** @param ports the worklist, the processes, the configuration, where mise is, the scripts and the log */
  constructor(private readonly ports: SyncPorts) {}

  /** `{tasks, events, jira}`, each `{ok, doc}` or `{ok: false, error}`. */
  async run(): Promise<Record<string, SyncPart>> {
    if (this.running) throw new Error("a sync is already running");
    this.running = true;
    try {
      const { processes, configuration, scripts } = this.ports;
      const folder = await processes.makeTemporaryFolder("dashboard-sync-");
      try {
        const result: Record<string, SyncPart> = {};
        try {
          result.tasks = {
            ok: true,
            doc: await this.ports.worklist.document(),
          };
        } catch (error) {
          result.tasks = {
            ok: false,
            error: PythonText.cut(ToolAnswers.message(error), 160),
          };
        }
        let events: string[] | null = null;
        try {
          events = Mise.uvExec(Mise.path(this.ports.mise));
        } catch (error) {
          result.events = {
            ok: false,
            error: PythonText.cut(ToolAnswers.message(error), 160),
          };
        }
        const [calendar, jira] = await Promise.allSettled([
          events
            ? this.script(
                [...events, scripts.events, configuration.file("feeds.json")],
                "events.json",
                folder,
              )
            : null,
          this.script(
            [...scripts.jira, configuration.file("jira.json")],
            "jira.json",
            folder,
          ),
        ]);
        if (events) result.events = SyncNow.settled(calendar) as SyncPart;
        result.jira = SyncNow.settled(jira) as SyncPart;
        return result;
      } finally {
        await processes.removeFolder(folder);
      }
    } finally {
      this.running = false;
    }
  }

  /** `run_script`: one script that writes JSON to a file in the folder. */
  async script(
    command: readonly string[],
    outName: string,
    folder: string,
  ): Promise<SyncPart> {
    const { processes, log } = this.ports;
    const out = `${folder}/${outName}`;
    const exit = await processes.run([...command, out], folder, 150);
    if (exit.timedOut) return { ok: false, error: "timed out" };
    if (exit.exitCode !== 0 || !(await processes.exists(out))) {
      // stderr may quote a feed URL, so only its last line goes back, with URLs removed
      const tail =
        PythonText.splitLines(PythonText.strip(exit.stderr)).at(-1) ??
        "no output";
      log.write(outName, "failed:", tail);
      return {
        ok: false,
        error: PythonText.cut(tail.replace(/\S+:\/\/\S+/g, "<url>"), 160),
      };
    }
    return { ok: true, doc: JSON.parse(await processes.readText(out)) };
  }

  private static settled<T>(outcome: PromiseSettledResult<T>): T {
    if (outcome.status === "rejected") throw outcome.reason;
    return outcome.value;
  }
}
