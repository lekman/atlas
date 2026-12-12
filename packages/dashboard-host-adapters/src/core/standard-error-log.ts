import type { Log } from "@atlas/dashboard-host";

/** Where each line goes; the process's standard error unless a test says otherwise. */
type Writer = (line: string) => void;

/**
 * The host's log on standard error, each line tagged "[dashboard-mcp]" as
 * the Python host tagged it. The Claude desktop app keeps it in its MCP log;
 * the Atlas server drops it.
 */
export class StandardErrorLog implements Log {
  /** @param writer where a finished line goes */
  constructor(
    private readonly writer: Writer = (line) => {
      process.stderr.write(`${line}\n`);
    },
  ) {}

  /** Writes the parts, joined by spaces, after the tag. */
  write(...parts: unknown[]): void {
    this.writer(["[dashboard-mcp]", ...parts.map(String)].join(" "));
  }
}
