/**
 * The tables behind the dispatcher and the account-switch rule.
 */
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * One row per signal the dispatcher decided about, by the signal's key, so
 * a signal is never acted on twice. The row is written before the act, as
 * `pending`, and holds the outcome after it; a row left `pending` by a
 * crash is not acted on again. See `dispatcher.ts`.
 */
export const dispatchDecisions = sqliteTable("dispatch_decisions", {
  signalKey: text("signal_key").primaryKey(),
  rule: text().notNull(),
  mode: text().notNull(),
  outcome: text().notNull(),
  /** `owner/name`, in lower case. */
  repository: text().notNull(),
  number: integer().notNull(),
  url: text().notNull(),
  /** For an alert: its type and severity, for the digest. */
  alertType: text("alert_type"),
  severity: text(),
  decidedAt: text("decided_at").notNull(),
});

/**
 * The task each delegated subject was given, such as a pull request or an
 * alert, so it is not delegated again while that task is open.
 */
export const dispatchDelegations = sqliteTable("dispatch_delegations", {
  /** `pr:owner/name#12` or `alert:dependabot:owner/name#3`, in lower case. */
  subject: text().primaryKey(),
  taskId: text("task_id").notNull(),
  delegatedAt: text("delegated_at").notNull(),
});

/**
 * One row per usage-limit signal the account-switch rule decided about, by
 * the signal's key, so a session is never restarted twice for one limit.
 * Written before the act, as `pending`. See `account-switch.ts`.
 */
export const accountSwitchDecisions = sqliteTable("account_switch_decisions", {
  signalKey: text("signal_key").primaryKey(),
  agentId: text("agent_id").notNull(),
  /** The account names from the accounts file; empty when there was none. */
  fromAccount: text("from_account"),
  toAccount: text("to_account"),
  mode: text().notNull(),
  outcome: text().notNull(),
  decidedAt: text("decided_at").notNull(),
});

/**
 * The newest usage limit seen on each configured account, so the rule does
 * not move a session onto an account that is limited while no session runs
 * under it. Only the account name, the kind and the times are kept.
 */
export const accountLimits = sqliteTable("account_limits", {
  account: text().primaryKey(),
  kind: text().notNull(),
  /** When the limit resets, ISO 8601; empty when Claude Code gave no time. */
  resetsAt: text("resets_at"),
  /** When a session on the account hit it, ISO 8601. */
  seenAt: text("seen_at").notNull(),
});
