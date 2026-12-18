/** What the account-switch rule decided about a usage-limit signal. */
import { z } from "zod/v4";

import { Identifier } from "../model";

/**
 * What the account-switch rule decided about a usage-limit signal. `switch`
 * restarts the session under another account (with mode `dry` it is only
 * recorded); `skip` is a signal the rule did not act on, with the reason;
 * `fail` is a restart that was tried and did not work.
 */
export const accountSwitchOutcomes = ["switch", "skip", "fail"] as const;
/** The schema of the account-switch rule's outcome. */
export const AccountSwitchOutcome = z.enum(accountSwitchOutcomes);
/** The account-switch rule's outcome. */
export type AccountSwitchOutcome = z.infer<typeof AccountSwitchOutcome>;

/** One account-switch decision, linked to its signal by `signalKey`. */
export const AccountSwitchEvent = z.object({
  type: z.literal("account-switch"),
  signalKey: z.string().min(1).max(512),
  /** `dry` records the restart without doing it. */
  mode: z.enum(["dry", "on"]),
  outcome: AccountSwitchOutcome,
  agentId: Identifier,
  /** The account the session ran under. */
  from: Identifier.nullable(),
  /** The account it moves to; null when it does not move. */
  to: Identifier.nullable(),
  /** The decision also asks the reader to look. */
  needsYou: z.boolean(),
  text: z.string().min(1),
});
/** One account-switch decision. */
export type AccountSwitchEvent = z.infer<typeof AccountSwitchEvent>;
