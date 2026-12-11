import { ToolAnswers } from "../core/tool-answers";
import type { ToolAnswer, ToolHandler } from "../core/types";
import { ToolList } from "./tool-list";

/** A JSON-RPC error a tools/call answers with, as the Python host raised LookupError. */
export class UnknownTool extends Error {
  /** JSON-RPC's "method not found". */
  readonly code = -32601;
  /** The error's kind, for logs. */
  override readonly name: string = "UnknownTool";
}

/** Sends each tools/call to its tool, and keeps a relay to Commander's tools. */
export class ToolDispatch {
  /**
   * @param handlers each tool's code, by the tool's name
   * @param relayOnly DASHBOARD_RELAY_ONLY=1: only Commander's tools answer
   */
  constructor(
    private readonly handlers: Readonly<Record<string, ToolHandler>>,
    private readonly relayOnly: boolean,
  ) {}

  /** One call's answer. Rejects with `UnknownTool` for a name the host does not have. */
  async call(name: string, args: Record<string, unknown>): Promise<ToolAnswer> {
    if (this.relayOnly && !ToolList.relays(name))
      return ToolAnswers.failed("this server only relays to Commander");
    const handler = Object.hasOwn(this.handlers, name)
      ? this.handlers[name]
      : undefined;
    if (!handler) throw new UnknownTool(`unknown tool ${name}`);
    return handler(args);
  }
}
