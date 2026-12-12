import type {
  ClientMaps,
  Clock,
  Configuration,
  Log,
  TaskDatabase,
  TasksConfiguration,
} from "../../core/types";
import type { DashboardFiles, VaultFiles } from "../types";

/** A clock the spec moves. */
export class FakeClock implements Clock {
  constructor(public at: Date) {}
  now(): Date {
    return new Date(this.at.getTime());
  }
  async sleep(): Promise<void> {
    // a spec never waits
  }
  monotonic(): number {
    return this.at.getTime() / 1000;
  }
}

/** A log the spec reads. */
export class FakeLog implements Log {
  readonly lines: string[] = [];
  write(...parts: unknown[]): void {
    this.lines.push(parts.map(String).join(" "));
  }
}

/** A task database answering from a function, recording each call. */
export class FakeDatabase implements TaskDatabase {
  readonly calls: [string, Record<string, unknown>][] = [];
  constructor(
    public settings: TasksConfiguration | null,
    public answer: (
      tool: string,
      args: Record<string, unknown>,
    ) => unknown = () => ({}),
  ) {}
  async configuration(): Promise<TasksConfiguration | null> {
    return this.settings;
  }
  async call(
    _settings: TasksConfiguration,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    this.calls.push([tool, args]);
    return this.answer(tool, args);
  }
}

/** The invented clients, as tasks.json names them. */
export const TASKS: TasksConfiguration = {
  url: "https://tasks.example/mcp",
  by: "Dashboard",
  clients: { "kestrel-freight": "kestrel" },
};

/** Files held in memory, for the vault and the Dashboard.md edit. */
export class MemoryFiles implements VaultFiles, DashboardFiles {
  readonly texts = new Map<string, string>();
  readonly times = new Map<string, number>();
  constructor(private readonly vault = "/vault") {}
  async readText(path: string): Promise<string> {
    const text = this.texts.get(path);
    if (text === undefined)
      throw new Error(`[Errno 2] No such file or directory: '${path}'`);
    return text;
  }
  readTextReplacing = (path: string) => this.readText(path);
  read = (path: string) => this.readText(path);
  async modifiedAt(path: string): Promise<Date> {
    return new Date((this.times.get(path) ?? 0) * 1000);
  }
  async modifiedSeconds(path: string): Promise<number> {
    return this.times.get(path) ?? 0;
  }
  async detailsFile(
    relative: string,
  ): Promise<{ path: string; modifiedAt: Date } | null> {
    const path = `${this.vault}/${relative}`;
    return this.texts.has(path)
      ? { path, modifiedAt: await this.modifiedAt(path) }
      : null;
  }
  async files(): Promise<string[]> {
    return [...this.texts.keys()]
      .filter((path) => path.startsWith(`${this.vault}/`))
      .map((path) => path.slice(this.vault.length + 1));
  }
  async write(path: string, text: string): Promise<void> {
    this.texts.set(path, text);
  }
  async replace(from: string, to: string): Promise<void> {
    this.texts.set(to, await this.readText(from));
    this.texts.delete(from);
  }
  async names(folder: string): Promise<string[]> {
    return [...this.texts.keys()]
      .filter((path) => path.startsWith(`${folder}/`))
      .map((path) => path.slice(folder.length + 1))
      .filter((name) => !name.includes("/"));
  }
  async makeFolder(): Promise<void> {
    // folders are implied by paths
  }
  async copyKeepingTimes(from: string, to: string): Promise<void> {
    this.texts.set(to, await this.readText(from));
    this.times.set(to, this.times.get(from) ?? 0);
  }
  async remove(path: string): Promise<void> {
    this.texts.delete(path);
  }
}

/** A configuration for the vault in memory. */
export class FakeConfiguration implements Configuration {
  readonly folder = "/vault/.dashboard";
  readonly vault = "/vault";
  readonly dashboard = "/vault/Dashboard.md";
  constructor(
    public maps: ClientMaps = {
      headings: {
        "halcyon labs": "halcyon",
        "kestrel freight": "kestrel",
        "larchwood studio": "larchwood",
      },
      names: { other: "Other" },
      githubOrgs: {},
    },
  ) {}
  file(name: string): string {
    return `${this.folder}/${name}`;
  }
  async clients(): Promise<ClientMaps> {
    return this.maps;
  }
}

/** A Dashboard.md with Focus, Tomorrow and Future, as the planner writes it. Friday 11 December 2026 is today. */
export const DASHBOARD = [
  "# Dashboard",
  "",
  "## Focus",
  "",
  "### Friday 11 December",
  "",
  "#### Halcyon Labs",
  "",
  "- [ ] 🔴🚧 **[HAL-12](https://halcyon.example/browse/HAL-12) Cut-over plan** — waits on risk sign-off [Details](Projects/Halcyon%20Labs/Cut-over.md)",
  "  - note under the item",
  "- [x] Send the weekly report.",
  "",
  "#### Kestrel Freight",
  "",
  "- [ ] 🟡 Route review 📅 10:00 – 10:30",
  "",
  "> [!note]- Tomorrow",
  "> ### Monday 14 December",
  ">",
  "> #### Larchwood Studio",
  ">",
  "> - [ ] ⚪🔄 Logo pass · second round",
  "> - [x] Done tomorrow is not shown",
  "",
  "> [!note]- Future",
  "> ### Wednesday 16 December",
  ">",
  "> #### Meridian Bank",
  ">",
  "> - [ ] 🟢 Quarterly review",
  "",
  "## Initiatives",
  "",
  "### Not a day",
  "- [ ] Not in Focus",
].join("\n");
