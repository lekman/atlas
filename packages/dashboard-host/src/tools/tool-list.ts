import type { ToolDescription } from "../core/types";
import tools from "./tools.json" with { type: "json" };

/** The tools a relay (DASHBOARD_RELAY_ONLY=1) offers: Commander's, and nothing else. */
const RELAY: readonly string[] = [
  "commander_send",
  "commander_plan",
  "commander_requests",
  "commander_answer",
];

/**
 * The host's tools as `tools/list` gives them. `tools.json` is the Python
 * host's TOOLS, written out as JSON, so every name, schema and description
 * stays exactly as the console and Claude read them.
 */
export class ToolList {
  /** Every tool, in the order the Python host listed them. */
  static all(): ToolDescription[] {
    return tools as ToolDescription[];
  }

  /** The tools to list: all of them, or a relay's four. */
  static offered(relayOnly: boolean): ToolDescription[] {
    return relayOnly
      ? ToolList.all().filter((tool) => RELAY.includes(tool.name))
      : ToolList.all();
  }

  /** Whether a relay offers the tool. */
  static relays(name: string): boolean {
    return RELAY.includes(name);
  }
}
