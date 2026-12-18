/** A happening on GitHub, as a signal. */
import { z } from "zod/v4";

import { Identifier } from "../model";
import {
  AlertSeverity,
  AlertType,
  ExternalSource,
  GithubSignalKind,
} from "./sources";

const HttpsUrl = z.url({ protocol: /^https$/ });

/**
 * One happening on GitHub, matched to a task or not. It holds no text an
 * author wrote: `text` is built by the server from the kind, the event and
 * the number.
 */
export const GithubSignalEvent = z.object({
  type: z.literal("signal"),
  source: ExternalSource,
  /** The source's own id for the happening. One signal per key. */
  key: z.string().min(1).max(512),
  kind: GithubSignalKind,
  /** The source's event name, such as `ci_failed` or `opened`. */
  event: z.string().regex(/^[a-z][a-z_]{0,39}$/),
  /** `owner/name`. */
  repository: z.string().min(3).max(140),
  number: z.number().int().positive(),
  /** The client id the source gave, or null when it gave none. */
  client: Identifier.nullable(),
  url: HttpsUrl,
  /** The backlog items the signal matched. Empty when it matched none. */
  recordIds: z.array(Identifier),
  alertType: AlertType.optional(),
  severity: AlertSeverity.nullable().optional(),
  /** When the source saw it, ISO 8601. */
  at: z.iso.datetime(),
  text: z.string().min(1),
});
/** One happening on GitHub. */
export type GithubSignalEvent = z.infer<typeof GithubSignalEvent>;
