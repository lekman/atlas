/** Every kind of signal, as one schema. */
import { z } from "zod/v4";

import { BackupSignalEvent } from "./backup-signal";
import { GithubSignalEvent } from "./github-signal";
import {
  IdleWithWorkSignalEvent,
  QuestionSignalEvent,
  UsageLimitSignalEvent,
} from "./session-signals";

/**
 * A happening in an outside system (GitHub, a Claude Code usage limit, an
 * agent's question), or in Atlas itself (an agent idle with open work, a
 * failing backup).
 */
export const SignalEvent = z.discriminatedUnion("kind", [
  GithubSignalEvent,
  UsageLimitSignalEvent,
  IdleWithWorkSignalEvent,
  QuestionSignalEvent,
  BackupSignalEvent,
]);
/** Any signal. */
export type SignalEvent = z.infer<typeof SignalEvent>;
