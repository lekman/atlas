/** Reports what each session is doing and its context size. */
import type { SessionReport } from "@atlas/collector";

import { call } from "./atlas-call";
import { log } from "./log";

/** Readings sent per agent, so an unchanged one is sent again only to stay fresh. */
const sent = new Map<string, { key: string; at: number }>();

/** Ten minutes: well inside the server's thirty-minute window. */
const RESEND_AFTER_MS = 10 * 60_000;

/**
 * Sends what the session is doing: its activity only while it is running,
 * and its context size. A reading is sent when it changes, and again after
 * ten minutes so the server keeps it.
 */
export async function sendActivity(
  agentId: string,
  report: SessionReport,
  now: Date,
  apply: boolean,
) {
  const reading = {
    activity: report.status === "running" ? report.activity : null,
    contextTokens: report.contextTokens,
  };
  const key = `${reading.activity}|${reading.contextTokens}`;
  const last = sent.get(agentId);
  if (last?.key === key && now.getTime() - last.at < RESEND_AFTER_MS) return;
  if (!apply) {
    log(
      "would report activity",
      agentId,
      reading.activity ?? "-",
      reading.contextTokens ?? "-",
    );
    return;
  }
  try {
    await call("report_activity", { agentId, ...reading });
    sent.set(agentId, { key, at: now.getTime() });
  } catch (err) {
    log(
      "activity not reported",
      agentId,
      String((err as Error).message).slice(0, 160),
    );
  }
}
