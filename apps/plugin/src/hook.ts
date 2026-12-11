#!/usr/bin/env bun
/**
 * The plugin's hook command. Claude Code runs it for each event in
 * hooks/hooks.json and waits for it, so it keeps only the fields it needs,
 * hands them to a detached copy of itself and exits at once. The copy reads
 * the session's name, asks Atlas for its agents, and makes the calls plan()
 * gives.
 *
 * It does nothing, quietly, where it cannot work: no Keychain (not macOS),
 * no atlas-token item, Atlas unreachable, or no agent for the session.
 * Atlas's address is ATLAS_MCP_URL (default the Mac mini's tailnet
 * address). The machine token is read from the Keychain item atlas-token
 * and never printed. Each failure is one line in ~/.claude/atlas/plugin.log:
 * the event, the tool and a fixed reason, never text a server or a session
 * wrote.
 */
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { bearerToken, callTool, reasonOf } from "./atlas-call";
import { HerdrMessage } from "./herdr-message";
import { HerdrReport } from "./herdr-report";
import {
  plan,
  readHookInput,
  vesselId,
  type AtlasAgent,
  type HookInput,
  type ToolCall,
} from "./plan";
import { rememberVessels, sessionName, trackedVessels } from "./session-state";

const HOME = homedir();
const ATLAS_URL =
  process.env.ATLAS_MCP_URL ?? "https://server.tail051b7.ts.net/mcp";
const STATE = join(HOME, ".claude", "atlas");
const INPUT_VARIABLE = "ATLAS_HOOK_INPUT";
const CONFIGURATION = process.env.CLAUDE_CONFIG_DIR;

/** One line in the plugin's log: the event, the tool and a fixed reason. */
function log(event: string, tool: string, error: unknown): void {
  try {
    mkdirSync(STATE, { recursive: true });
    appendFileSync(
      join(STATE, "plugin.log"),
      `${new Date().toISOString()} ${event} ${tool} ${reasonOf(error)}\n`,
    );
  } catch {
    // a log that cannot be written is not worth stopping for
  }
}

async function send(input: HookInput): Promise<void> {
  const bearer = bearerToken(ATLAS_URL);
  if (bearer === null) return;
  const vessels = trackedVessels(STATE, input.sessionId);
  // Skip the round trip when nothing can come of it: a stop for a vessel
  // this session never launched, an end with none out, or no session name.
  if (
    input.event === "SubagentStop" &&
    !(input.agentId && vessels.includes(vesselId(input.agentId)))
  )
    return;
  if (input.event === "SessionEnd" && vessels.length === 0) return;
  const name = sessionName(HOME, input.sessionId, CONFIGURATION);
  if (!name && input.event !== "SessionEnd" && input.event !== "SubagentStop")
    return;
  let agents: AtlasAgent[];
  try {
    const listed = (await callTool(ATLAS_URL, bearer, "list_agents", {})) as {
      agents?: AtlasAgent[];
    };
    agents = listed.agents ?? [];
  } catch (error) {
    log(input.event, "list_agents", error);
    return;
  }
  const steps = plan(input, name, agents, vessels);
  const done: ToolCall[] = [];
  for (const call of steps.calls) {
    try {
      await callTool(ATLAS_URL, bearer, call.tool, call.arguments);
      done.push(call);
    } catch (error) {
      log(input.event, call.tool, error);
    }
  }
  // Track a vessel only once Atlas has it; untrack whatever the plan let go.
  const launched = done
    .filter((call) => call.tool === "launch_vessel")
    .map((call) => call.arguments.vesselId ?? "");
  rememberVessels(
    STATE,
    input.sessionId,
    steps.track.filter((id) => launched.includes(id)),
    steps.untrack,
  );
}

if (import.meta.main) {
  const handed = process.env[INPUT_VARIABLE];
  const message = handed ? JSON.parse(handed) : null;
  if (message?.hook_event_name === "UserPromptSubmit") {
    const bearer = bearerToken(ATLAS_URL) ?? "";
    await HerdrReport.send(
      message.sender,
      HerdrReport.reach(ATLAS_URL, bearer, message.session_id),
    ).catch((error) => log("UserPromptSubmit", "send_message", error));
    process.exit(0);
  }
  if (handed) {
    try {
      const input = readHookInput(JSON.parse(handed));
      if (input) await send(input);
    } catch (error) {
      log("hook", "-", error);
    }
    process.exit(0);
  }
  let input: HookInput | null = null;
  let prompt: Record<string, string> | null = null;
  try {
    const json = JSON.parse(await Bun.stdin.text());
    [input, prompt] = [readHookInput(json), HerdrMessage.handover(json)];
  } catch {
    process.exit(0);
  }
  if (!input && !prompt) process.exit(0);
  const child = spawn(process.execPath, [import.meta.path], {
    detached: true,
    stdio: "ignore",
    env: {
      ...process.env,
      [INPUT_VARIABLE]: JSON.stringify(
        prompt ?? {
          hook_event_name: input?.event,
          session_id: input?.sessionId,
          agent_id: input?.agentId,
          agent_type: input?.agentType,
          notification_type: input?.notificationType,
        },
      ),
    },
  });
  child.unref();
  process.exit(0);
}
