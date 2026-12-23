import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import { ToolAnswers } from "../core/tool-answers";
import type {
  Clock,
  Configuration,
  Log,
  WorklistDocument,
  WorklistSource,
} from "../core/types";
import { DashboardParse } from "./dashboard-parse";
import type { DetailsPages } from "./details-pages";
import { PythonData } from "./python-data";
import type { TaskReads } from "./task-reads";
import type { VaultFiles } from "./types";

/** What the worklist reads. */
export interface WorklistPorts {
  configuration: Configuration;
  vault: VaultFiles;
  reads: TaskReads;
  details: DetailsPages;
  clock: Clock;
  log: Log;
}

/**
 * dashboard_mcp.py's `tasks_doc`: Dashboard.md, with the clients named in
 * tasks.json read live from the task database instead. A database failure
 * leaves the vault's part showing, and the page names the failure.
 */
export class Worklist implements WorklistSource {
  /** @param ports the configuration, the vault, the database reads, the details pages, the clock and the log */
  constructor(private readonly ports: WorklistPorts) {}

  /** The worklist as it is now. */
  async document(): Promise<WorklistDocument> {
    const { configuration, vault, reads, details, clock, log } = this.ports;
    const dashboard = configuration.dashboard;
    const today = Times.localDate(clock.now());
    const text = await vault.readText(dashboard);
    let items = DashboardParse.parse(
      text,
      today,
      (await configuration.clients()).headings,
    );
    let database: Record<string, unknown>;
    let questions: string[] = [];
    try {
      const moved = await reads.customers();
      const [found, status, asked] = await reads.items(today);
      questions = asked;
      items = items.filter((item) => !moved.has(item.customer)).concat(found);
      database = status;
    } catch (error) {
      const message = ToolAnswers.message(error);
      log.write("task database failed:", message);
      database = { ok: false, error: PythonText.cut(message, 200) };
    }
    for (const item of items) {
      // the page refreshes its copy of a details page when this changes
      const page = PythonData.truthy(item.details)
        ? await details.file(item.details)
        : null;
      item.detailsAt = page ? Times.isoSeconds(page.modifiedAt) : null;
      if (!page) item.details = null;
    }
    const modified = await vault.modifiedAt(dashboard);
    return {
      vault: Worklist.folderName(dashboard),
      syncedAt: Times.isoSeconds(clock.now()),
      sourceModifiedAt: Times.isoSeconds(modified),
      items,
      database,
      questions,
    };
  }

  /** `dashboard.parent.name`: the name of the folder that holds the file. */
  static folderName(path: string): string {
    const parts = path.split("/").filter((part) => part !== "");
    return parts.at(-2) ?? "";
  }
}
