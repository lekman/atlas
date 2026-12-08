/** The options and the shape of the fake runtime that stories and tests use. */
import type { ClaudeRuntime, ErrorCode, HostMode } from "../types";

/** Answers a tool call; throw `{ code }` to fail it. */
export type ToolHandler = (
  args: Record<string, unknown> | null,
) => unknown | Promise<unknown>;

/** One tool call the fake received. */
export interface FakeCall {
  server: string;
  tool: string;
  args: Record<string, unknown> | null;
}

/** What the fake starts with. */
export interface FakeRuntimeOptions {
  /** Handlers keyed `server/tool`. A missing one fails with `not_in_manifest`. */
  tools?: Record<string, ToolHandler>;
  /** Stored documents keyed by path. */
  docs?: Record<string, unknown>;
  /**
   * Act as the VS Code extension, which offers `host`. Without it, `host`
   * fails with `not_granted`, as in the artifact.
   */
  host?: FakeHostOptions;
}

/** How the fake acts as the VS Code extension's `host`. */
export interface FakeHostOptions {
  /** Set to make this page one task's details tab. */
  mode?: HostMode;
  /** `openDetails` fails with this code, as when the editor cannot open the tab. */
  refuse?: ErrorCode;
}

/** A `window.claude` that records what the page asked of it. */
export interface FakeRuntime extends ClaudeRuntime {
  /** Every tool call, in order. */
  readonly calls: FakeCall[];
  /** The store as it is now. */
  readonly docs: Map<string, unknown>;
  /** Replace or add a tool handler. */
  setTool(server: string, tool: string, handler: ToolHandler): void;
  /** Every ref the page asked the host to open details for, in order. */
  readonly opened: string[];
}
