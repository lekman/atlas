import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

import { callTool } from "./atlas-call";
import { HerdrMessage, type HerdrTerminal } from "./herdr-message";
import type { AtlasAgent } from "./plan";
import { sessionName } from "./session-state";

const HC = process.env.HERDR_HC ?? join(homedir(), ".local", "bin", "hc");

/** What the report reaches out to: Atlas's tools, Herdr's terminals and the session's own name. */
export interface ReportReach {
  call(tool: string, input: Record<string, string>): Promise<unknown>;
  terminal(address: string): HerdrTerminal | null;
  ownName: string | null;
  ownTerminal: string | undefined;
}

/** A terminal as Herdr describes it, or null when hc has none by that address. */
function terminal(address: string): HerdrTerminal | null {
  const run = spawnSync(HC, ["get", address, "--json"], {
    encoding: "utf8",
    timeout: 5000,
  });
  return run.status === 0 ? (JSON.parse(run.stdout) as HerdrTerminal) : null;
}

/**
 * Tells Atlas that this session received a message through Herdr, so the
 * Star Map draws a tight beam between the two ships. This session is known
 * by its own name, or else by its own Herdr terminal.
 */
export class HerdrReport {
  /** What a hook on this machine reaches: Atlas at `url`, and the hc command. */
  static reach(url: string, bearer: string, sessionId: string): ReportReach {
    return {
      call: (tool, input) => callTool(url, bearer, tool, input),
      terminal,
      ownName: sessionName(homedir(), sessionId, process.env.CLAUDE_CONFIG_DIR),
      ownTerminal: process.env.HC_TERMINAL_ID,
    };
  }

  /** Reports the message from the terminal at `sender`, when both ends are Atlas agents. */
  static async send(sender: string, reach: ReportReach): Promise<void> {
    const listed = (await reach.call("list_agents", {})) as {
      agents?: AtlasAgent[];
    };
    const agents = listed.agents ?? [];
    const here = reach.ownTerminal ? reach.terminal(reach.ownTerminal) : null;
    const ownNames = [
      ...(reach.ownName ? [reach.ownName] : []),
      ...HerdrMessage.names(here),
    ];
    const report = HerdrMessage.report(
      HerdrMessage.agent(HerdrMessage.names(reach.terminal(sender)), agents),
      HerdrMessage.agent(ownNames, agents),
    );
    if (report) await reach.call("send_message", report);
  }
}
