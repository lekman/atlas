/**
 * The dispatcher's rules and what each decision can come to. The server's
 * configuration gives each rule its own mode.
 */
import { z } from "zod/v4";

/** The dispatcher's rules on GitHub signals. */
export const githubDispatchRules = [
  "merge-approved",
  "fix-failed-checks",
  "alert-by-severity",
] as const;
/** The schema of a rule on GitHub signals. */
export const GithubDispatchRule = z.enum(githubDispatchRules);
/** A rule on GitHub signals. */
export type GithubDispatchRule = z.infer<typeof GithubDispatchRule>;

/** The dispatcher's rules on agents. */
export const agentDispatchRules = ["nudge-idle-with-work"] as const;
/** The schema of a rule on agents. */
export const AgentDispatchRule = z.enum(agentDispatchRules);
/** A rule on agents. */
export type AgentDispatchRule = z.infer<typeof AgentDispatchRule>;

/** The dispatcher's rules. Each has its own mode in the server's configuration. */
export const dispatchRules = [
  ...githubDispatchRules,
  ...agentDispatchRules,
] as const;
/** The schema of any dispatcher rule. */
export const DispatchRule = z.enum(dispatchRules);
/** Any dispatcher rule. */
export type DispatchRule = z.infer<typeof DispatchRule>;

/**
 * What the dispatcher decided. `merge`, `delegate` and `digest` are acts;
 * with mode `dry` the act is only recorded. `skip` is a rule that applied
 * but whose conditions did not hold; `fail` is an act that was tried and
 * did not work.
 */
export const dispatchOutcomes = [
  "merge",
  "delegate",
  "digest",
  "skip",
  "fail",
] as const;
/** The schema of a GitHub rule's outcome. */
export const DispatchOutcome = z.enum(dispatchOutcomes);
/** A GitHub rule's outcome. */
export type DispatchOutcome = z.infer<typeof DispatchOutcome>;

/**
 * What the nudge rule decided about an agent idle with open work. `wake`
 * asks the agent's session to continue a task; `ask` asks you to restart
 * a session that is gone; `fail` is a wake that was tried and did not work.
 */
export const agentDispatchOutcomes = ["wake", "ask", "skip", "fail"] as const;
/** The schema of the nudge rule's outcome. */
export const AgentDispatchOutcome = z.enum(agentDispatchOutcomes);
/** The nudge rule's outcome. */
export type AgentDispatchOutcome = z.infer<typeof AgentDispatchOutcome>;
