/**
 * Where a signal comes from and what it is about: the outside systems and
 * Atlas itself, the kinds of subject, and the kinds of usage limit and
 * security alert a signal can carry.
 */
import { z } from "zod/v4";

/** Every system a signal or an outside event can come from, Atlas included. */
export const externalSources = [
  "github",
  "ci",
  "calendar",
  "jira",
  "mail",
  "monday",
  "claude",
  "atlas",
] as const;
/** The schema of one source. */
export const ExternalSource = z.enum(externalSources);
/** One source. */
export type ExternalSource = z.infer<typeof ExternalSource>;

/** Each source's name, as a person reads it in the log. */
export const externalSourceNames: Record<ExternalSource, string> = {
  github: "GitHub",
  ci: "CI",
  calendar: "Calendar",
  jira: "Jira",
  mail: "Mail",
  monday: "monday.com",
  claude: "Claude Code",
  atlas: "Atlas",
};

/** What a GitHub signal is about: a pull request, an issue, or a security alert. */
export const githubSignalKinds = ["pr", "issue", "alert"] as const;
/** The schema of a GitHub signal's subject. */
export const GithubSignalKind = z.enum(githubSignalKinds);
/** A GitHub signal's subject. */
export type GithubSignalKind = z.infer<typeof GithubSignalKind>;

/**
 * What a signal is about: a GitHub subject, a Claude Code session that hit
 * a usage limit, an agent that holds open work and is not working, a
 * question a session asked the person, or a backup that stopped working.
 */
export const signalKinds = [
  ...githubSignalKinds,
  "usage-limit",
  "question",
  "agent",
  "backup",
] as const;
/** The schema of a signal's subject. */
export const SignalKind = z.enum(signalKinds);
/** A signal's subject. */
export type SignalKind = z.infer<typeof SignalKind>;

/**
 * Which subscription limit a Claude Code session hit: the five-hour
 * "session" limit, the "weekly" limit, or another kind Claude Code adds.
 */
export const usageLimitKinds = ["session", "weekly", "other"] as const;
/** The schema of a usage limit's kind. */
export const UsageLimitKind = z.enum(usageLimitKinds);
/** A usage limit's kind. */
export type UsageLimitKind = z.infer<typeof UsageLimitKind>;

/** Which GitHub scanner raised a security alert. */
export const alertTypes = [
  "dependabot",
  "code_scanning",
  "secret_scanning",
] as const;
/** The schema of a security alert's scanner. */
export const AlertType = z.enum(alertTypes);
/** A security alert's scanner. */
export type AlertType = z.infer<typeof AlertType>;

/** How severe a security alert is, worst first. */
export const alertSeverities = ["critical", "high", "medium", "low"] as const;
/** The schema of a security alert's severity. */
export const AlertSeverity = z.enum(alertSeverities);
/** A security alert's severity. */
export type AlertSeverity = z.infer<typeof AlertSeverity>;
