import type { Clock } from "../core/types";
import { DashboardInsert } from "./dashboard-insert";
import { DashboardLines } from "./dashboard-lines";
import { DashboardScan } from "./dashboard-scan";
import { EditError } from "./edit-error";
import type { DashboardFiles } from "./types";

const KEEP_SECONDS = 14 * 86400;

/**
 * dashboard_edit.py: closes or moves one Dashboard.md item by its ref,
 * following the Obsidian plugin's write protocol. Refuses on an iCloud
 * conflict copy, snapshots outside the vault and prunes snapshots after 14
 * days, writes through a temporary file, then reads the file again.
 */
export class DashboardEdit {
  /**
   * @param files the file work
   * @param snapshots the snapshot folder, ~/.claude/dashboard-snapshots
   * @param clock the time, for the snapshot's name and the pruning
   */
  constructor(
    private readonly files: DashboardFiles,
    private readonly snapshots: string,
    private readonly clock: Clock,
  ) {}

  /** `apply`: "done" or "move" (to today, tomorrow or backlog) one item. */
  async apply(
    dashboard: string,
    ref: string,
    action: string,
    to: unknown,
    today: string,
  ): Promise<{ ok: true; snapshot: string }> {
    let lines = (await this.files.read(dashboard)).split("\n");
    const record = DashboardScan.find(DashboardScan.scan(lines), ref);
    const raw = lines[record.at] ?? "";
    let expect: string;
    if (action === "done") {
      if (record.done) throw new EditError("that item is already done");
      lines[record.at] = raw.replace("- [ ]", "- [x]");
      expect = DashboardLines.content(lines[record.at] ?? "");
    } else if (action === "move") {
      if (to !== "today" && to !== "tomorrow" && to !== "backlog")
        throw new EditError("move needs to: today, tomorrow or backlog");
      if (record.band === to)
        throw new EditError(`that item is already in ${to}`);
      const end = DashboardScan.blockEnd(lines, record.at);
      const moved = lines
        .slice(record.at, end)
        .map((line) => DashboardLines.content(line));
      lines.splice(record.at, end - record.at);
      const [dayAt, withDay] = DashboardInsert.targetDay(
        lines,
        DashboardScan.scan(lines),
        to,
        today,
      );
      const prefix = to === "today" ? "" : "> ";
      const client = record.client || "**Other**";
      lines = DashboardInsert.insertItem(
        withDay,
        dayAt,
        client,
        moved.map((line) => prefix + line),
        prefix,
      );
      expect = moved[0] ?? "";
    } else throw new EditError("unknown action");
    const snapshot = await this.guard(dashboard);
    const temporary = `${DashboardEdit.folder(dashboard)}/.Dashboard.md.dashboard-edit`;
    await this.files.write(temporary, lines.join("\n"));
    await this.files.replace(temporary, dashboard);
    const after = (await this.files.read(dashboard)).split("\n");
    if (!after.some((line) => DashboardLines.content(line) === expect))
      throw new EditError(
        `the edit did not stick (another writer?); snapshot at ${snapshot}`,
      );
    return { ok: true, snapshot };
  }

  /** `guard`: refuses on a conflict copy, snapshots Dashboard.md and prunes old snapshots. The snapshot's path. */
  async guard(dashboard: string): Promise<string> {
    const names = await this.files.names(DashboardEdit.folder(dashboard));
    if (names.some((name) => DashboardEdit.matches(name, "Dashboard ")))
      throw new EditError(
        "an iCloud conflict copy of Dashboard.md exists; resolve it in Obsidian first",
      );
    await this.files.makeFolder(this.snapshots);
    const now = this.clock.now();
    const snapshot = `${this.snapshots}/Dashboard-${DashboardEdit.stamp(now)}.md`;
    await this.files.copyKeepingTimes(dashboard, snapshot);
    const cutoff = now.getTime() / 1000 - KEEP_SECONDS;
    for (const name of await this.files.names(this.snapshots)) {
      if (!DashboardEdit.matches(name, "Dashboard-")) continue;
      const old = `${this.snapshots}/${name}`;
      if ((await this.files.modifiedSeconds(old)) < cutoff)
        await this.files.remove(old);
    }
    return snapshot;
  }

  /** The local time as `%Y%m%d-%H%M%S`. */
  static stamp(now: Date): string {
    const two = (value: number) => String(value).padStart(2, "0");
    return `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
  }

  /** Whether a name matches the glob `<start>*.md`. */
  private static matches(name: string, start: string): boolean {
    return (
      name.startsWith(start) &&
      name.endsWith(".md") &&
      name.length >= start.length + 3
    );
  }

  private static folder(path: string): string {
    const cut = path.lastIndexOf("/");
    return cut <= 0 ? (cut === 0 ? "/" : ".") : path.slice(0, cut);
  }
}
