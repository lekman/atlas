import { TaskTools } from "../task-tools";
import type { ScriptExit } from "../types";
import {
  DASHBOARD,
  FakeClock,
  FakeConfiguration,
  FakeDatabase,
  FakeLog,
  MemoryFiles,
  TASKS,
} from "./fakes";

/** Friday 11 December 2026, 15:04:05 on this machine's clock. */
export const NOW = new Date(2026, 11, 11, 15, 4, 5);

/** TaskTools on the invented vault and a fake database. */
export class TaskToolsFixture {
  /** The tools, their fakes and their handlers. */
  static make(
    answer: (tool: string, args: Record<string, unknown>) => unknown = () => ({
      items: [],
    }),
  ) {
    const files = new MemoryFiles();
    files.texts.set("/vault/Dashboard.md", DASHBOARD);
    const database = new FakeDatabase(TASKS, answer);
    const log = new FakeLog();
    const exit: ScriptExit = { timedOut: false, exitCode: 1, stderr: "" };
    const tools = new TaskTools({
      configuration: new FakeConfiguration(),
      database,
      vault: files,
      dashboardFiles: files,
      processes: {
        makeTemporaryFolder: async () => "/temporary/sync",
        removeFolder: async () => undefined,
        run: async () => exit,
        exists: async () => false,
        readText: async () => "",
      },
      mise: {
        which: () => null,
        exists: () => false,
        home: "/home",
        workingFolder: () => "/",
      },
      scripts: {
        events: "/code/sync_events.py",
        jira: ["/bin/bun", "/code/src/jira/main.ts"],
      },
      snapshots: "/home/.claude/dashboard-snapshots",
      clock: new FakeClock(NOW),
      log,
    });
    return { tools, files, database, log, handlers: tools.handlers() };
  }
}
