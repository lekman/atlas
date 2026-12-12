import type { ToolAnswer, ToolDescription } from "@atlas/dashboard-host";

/** The host's tools as a caller serves them: the list, and a call to one. */
export interface ServedTools {
  /** The tools `tools/list` answers with. */
  list: ToolDescription[];
  /** One tools/call. Rejects with `UnknownTool` (JSON-RPC code -32601) for a name the host does not have. */
  call(name: string, args: Record<string, unknown>): Promise<ToolAnswer>;
}
