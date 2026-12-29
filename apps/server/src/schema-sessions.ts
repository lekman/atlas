/**
 * The tables that follow Claude Code sessions and agents that sit idle with work.
 */
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { agents } from "./schema-dataset";

/**
 * A session's state as Atlas keeps it: Claude Code's own three, `limited`
 * for a session whose transcript shows a usage limit, and `offline`.
 */
export type SessionState = "busy" | "waiting" | "limited" | "idle" | "offline";

/**
 * Agents whose status follows a Claude Code session on this machine (see
 * `session-source.ts`). A roster agent gets a row the first time a live
 * session matches it, so a restart still knows to set it offline. A docked
 * agent is one the reader made for a session that matched no agent, in the
 * home client's group; the reader removes it again. Only the session's
 * name, in lower case, and its last state are kept.
 */
export const sessionAgents = sqliteTable("session_agents", {
  agentId: text("agent_id")
    .primaryKey()
    .references(() => agents.id, { onDelete: "cascade" }),
  docked: integer({ mode: "boolean" }).notNull(),
  /** The session name the agent was matched or docked by, trimmed and in lower case. */
  sessionName: text("session_name").notNull(),
  /** The session's state at the last poll: `busy`, `waiting`, `limited`, `idle` or `offline`. */
  lastState: text("last_state").$type<SessionState>().notNull(),
  /** When the session was first seen gone, ISO 8601; empty while it is live. */
  offlineSince: text("offline_since"),
});

/**
 * One row per agent the idle-with-work watcher has flagged (see
 * `idle-with-work.ts`). `signalKey` is the open spell's key, empty once it
 * is cleared; the spell's fields are kept so the clearing signal can name
 * them after a restart. `nudgedAt` is the last nudge, kept across spells,
 * so the rule's cool-down holds.
 */
export const idleWithWork = sqliteTable("idle_with_work", {
  agentId: text("agent_id").primaryKey(),
  signalKey: text("signal_key"),
  /** `idle` or `gone`. */
  session: text(),
  /** When the spell began, ISO 8601. */
  since: text(),
  clientId: text("client_id"),
  /** The open task ids at the start of the spell. */
  taskIds: text("task_ids", { mode: "json" }).$type<string[]>(),
  /** When the rule last nudged the agent, ISO 8601, in any mode. */
  nudgedAt: text("nudged_at"),
});
