import type {
  ClientMaps,
  Clock,
  Configuration,
  Log,
  TaskDatabase,
  TasksConfiguration,
  WorklistDocument,
} from "../../core/types";
import type {
  AtlasServer,
  CommanderClient,
  CommanderToolPorts,
  FinanceFiles,
  GitHub,
  GitHubRun,
  ReleaseCheck,
  ReleaseRun,
} from "../types";

/** One request a fake received. */
export interface Sent {
  method: string;
  path: string;
  body?: unknown;
}

/** A clock the spec moves: `now` for the wall clock, `monotonic` and `sleep` for waits. */
export class FakeClock implements Clock {
  at = new Date("2026-12-11T09:30:00Z");
  ticks = 0;
  now(): Date {
    return new Date(this.at.getTime());
  }
  async sleep(seconds: number): Promise<void> {
    this.ticks += seconds;
    this.at = new Date(this.at.getTime() + seconds * 1000);
  }
  monotonic(): number {
    return this.ticks;
  }
}

/** A log that keeps its lines. */
export class FakeLog implements Log {
  readonly lines: unknown[][] = [];
  write(...parts: unknown[]): void {
    this.lines.push(parts);
  }
}

/** Commander, answering each request with `answer`. */
export class FakeCommander implements CommanderClient {
  readonly sent: Sent[] = [];
  constructor(public answer: (sent: Sent) => unknown = () => null) {}
  async request(
    method: "GET" | "POST",
    path: string,
    body?: unknown,
  ): Promise<unknown> {
    const sent = { method, path, body };
    this.sent.push(sent);
    return this.answer(sent);
  }
}

/** The Atlas server, with each read given by the spec. */
export class FakeAtlas implements AtlasServer {
  readonly sent: Sent[] = [];
  reads: Record<string, unknown> = {};
  headers: Record<string, string> = {};
  questions: unknown = [];
  posted: () => void = () => undefined;
  within: (path: string, seconds: number) => unknown = () => ({});
  async get(path: string, headers?: Record<string, string>): Promise<unknown> {
    this.sent.push({ method: "GET", path });
    const read = this.reads[path];
    if (read instanceof Error) throw read;
    if (read === undefined) throw new Error(`unexpected path ${path}`);
    if (headers) Object.assign(headers, this.headers);
    return structuredClone(read);
  }
  async getWithin(path: string, seconds: number): Promise<unknown> {
    return this.within(path, seconds);
  }
  async network(): Promise<unknown> {
    return { hosts: [] };
  }
  async openQuestions(): Promise<unknown> {
    if (this.questions instanceof Error) throw this.questions;
    return this.questions;
  }
  async postAnswer(path: string, body: unknown): Promise<void> {
    this.sent.push({ method: "POST", path, body });
    this.posted();
  }
}

/** The task database, answering each call with `answer`. */
export class FakeTasks implements TaskDatabase {
  readonly calls: { tool: string; args: Record<string, unknown> }[] = [];
  constructor(
    public settings: TasksConfiguration | null = {
      url: "https://tasks.example.test/mcp",
      clients: { "halcyon-labs": "halcyon", "kestrel-freight": "kestrel" },
    },
    public answer: (
      tool: string,
      args: Record<string, unknown>,
    ) => unknown = () => ({}),
  ) {}
  async configuration(): Promise<TasksConfiguration | null> {
    return this.settings;
  }
  async call(
    _: TasksConfiguration,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    this.calls.push({ tool, args });
    return this.answer(tool, args);
  }
}

/** The client names and organisations of the invented dataset. */
export const CLIENTS: ClientMaps = {
  headings: { "halcyon labs": "halcyon" },
  names: {
    halcyon: "Halcyon Labs",
    kestrel: "Kestrel Freight",
    other: "Other",
  },
  githubOrgs: { halcyon: "halcyon-labs" },
};

/** A configuration folder that only knows the client maps. */
export class FakeConfiguration implements Configuration {
  readonly folder = "/settings";
  readonly vault = "/vault";
  readonly dashboard = "/vault/Dashboard.md";
  file(name: string): string {
    return `/settings/${name}`;
  }
  async clients(): Promise<ClientMaps> {
    return CLIENTS;
  }
}

/** Every port, faked; `items` is the worklist. */
export class FakePorts {
  readonly clock = new FakeClock();
  readonly log = new FakeLog();
  readonly commander = new FakeCommander();
  readonly atlas = new FakeAtlas();
  readonly tasks = new FakeTasks();
  readonly configuration = new FakeConfiguration();
  items: Record<string, unknown>[] = [];
  graphql: (args: readonly string[]) => GitHubRun = () => ({
    exitCode: 0,
    stdout: "{}",
    stderr: "",
  });
  release: () => ReleaseRun = () => ({
    branch: "release/1",
    rows: [],
    drift: [],
  });
  files: Record<string, string | Error> = {};
  dayConfiguration: string | null = null;
  relayOnly = false;

  /** The ports, as the tools take them. */
  ports(): CommanderToolPorts {
    const github: GitHub = { graphql: async (args) => this.graphql(args) };
    const release: ReleaseCheck = { run: async () => this.release() };
    const finance: FinanceFiles = {
      configuration: async () => this.dayConfiguration,
      expand: (path) => path.replace(/^~/, "/home"),
      read: async (path) => {
        const file = this.files[path];
        if (file instanceof Error) throw file;
        return file ?? null;
      },
    };
    const worklist = {
      document: async (): Promise<WorklistDocument> => this.document(),
    };
    return {
      commander: this.commander,
      atlas: this.atlas,
      github,
      identifiers: { uuid: () => "0f0e0d0c-0b0a-4908-8706-050403020100" },
      finance,
      release,
      tasks: this.tasks,
      worklist,
      configuration: this.configuration,
      clock: this.clock,
      log: this.log,
      relayOnly: this.relayOnly,
    };
  }

  private document(): WorklistDocument {
    return {
      vault: "vault",
      syncedAt: "2026-12-11T09:30:00+00:00",
      sourceModifiedAt: "2026-12-11T09:00:00+00:00",
      items: this.items,
      database: { ok: true },
    };
  }
}
