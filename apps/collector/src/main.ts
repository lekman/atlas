#!/usr/bin/env bun
// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * The Atlas collector for one machine. Every 15 seconds (ATLAS_COLLECTOR_SECONDS)
 * it reads the Claude Code
 * sessions here (their records, or for a screen-run session its command
 * line) and the tail of each transcript, works out what each is doing with
 * @atlas/collector, and reports a change to Atlas with report_status.
 *
 *   bun apps/collector/src/main.ts            print what it would report, once
 *   bun apps/collector/src/main.ts --apply    report, every 15 seconds
 *   bun apps/collector/src/main.ts --apply --once
 *   bun apps/collector/src/main.ts --list     each session as read here, without calling Atlas
 *
 * Sessions with a record in ~/.claude/sessions are left to the Atlas server
 * where it runs on this machine (ATLAS_SESSIONS_DIR); pass --with-records on
 * a machine without the server to report those too.
 *
 * Atlas's address is ATLAS_MCP_URL (default the Mac mini's tailnet address).
 * The machine token is read from the Keychain item atlas-token on each call
 * and never printed. Only a session name, enums, numbers and fixed notes
 * leave this machine.
 */
import {
  matchAgent,
  readTail,
  reportFor,
  type SessionRecord,
} from "@atlas/collector";

import { sendActivity } from "./activity";
import { call } from "./atlas-call";
import { type AtlasAgent, decide } from "./decide";
import { log } from "./log";
import { list, sessions } from "./sessions";
import { lastLines } from "./tail";

const EVERY_SECONDS = Number(process.env.ATLAS_COLLECTOR_SECONDS ?? 15);
if (!Number.isFinite(EVERY_SECONDS) || EVERY_SECONDS < 5)
  throw new Error("ATLAS_COLLECTOR_SECONDS must be 5 or more");
const APPLY = process.argv.includes("--apply");
const ONCE = process.argv.includes("--once") || !APPLY;
const TAIL_LINES = 400;
const WITH_RECORDS = process.argv.includes("--with-records");

/**
 * Whether the collector reports this session's status. Sessions with a
 * record are left to the Atlas server on this machine unless --with-records
 * is given. Activity and context are reported for every session, because
 * the server does not read them.
 */
const reportsStatus = (record: SessionRecord) =>
  WITH_RECORDS || record.state === null;

async function tick() {
  const now = new Date();
  const reports = sessions()
    .map(({ record, transcript }) => {
      const tail = readTail(
        transcript ? lastLines(transcript, TAIL_LINES) : [],
      );
      const r = reportFor(record, tail, now);
      const quiet = tail.lastWriteAt
        ? now.getTime() - Date.parse(tail.lastWriteAt)
        : Infinity;
      return r ? { report: r, quiet, record } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const { agents } = (await call("list_agents", {})) as {
    agents: AtlasAgent[];
  };
  // One reading per agent: of several sessions on it, the running one, then
  // the one written to last.
  const busiest = new Map<string, (typeof reports)[number]>();
  for (const entry of reports) {
    const agent = matchAgent(entry.report.name, agents);
    if (!agent) continue;
    const best = busiest.get(agent.id);
    const running = (e: typeof entry) => e.report.status === "running";
    if (
      !best ||
      (running(entry) && !running(best)) ||
      (running(entry) === running(best) && entry.quiet < best.quiet)
    )
      busiest.set(agent.id, entry);
  }
  for (const [agentId, { report }] of busiest)
    await sendActivity(agentId, report, now, APPLY);
  for (const { report, quiet, record } of reports) {
    const agent = matchAgent(report.name, agents);
    if (!agent) continue;
    if (!reportsStatus(record)) continue;
    const change = decide(report, agent, quiet);
    if (!change) continue;
    if (!APPLY) {
      log("would report", agent.id, change.status, `"${change.note}"`);
      continue;
    }
    try {
      await call("report_status", { agentId: agent.id, ...change });
      log("reported", agent.id, change.status, `"${change.note}"`);
    } catch (err) {
      log(
        "not reported",
        agent.id,
        String((err as Error).message).slice(0, 160),
      );
    }
  }
  if (!APPLY) log(`dry run: ${reports.length} sessions read`);
}

if (process.argv.includes("--list")) {
  list(TAIL_LINES);
  process.exit(0);
}

await tick().catch((e) =>
  log("tick failed:", String((e as Error).message ?? e).slice(0, 200)),
);
if (!ONCE)
  setInterval(
    () =>
      tick().catch((e) =>
        log("tick failed:", String((e as Error).message ?? e).slice(0, 200)),
      ),
    EVERY_SECONDS * 1000,
  );
