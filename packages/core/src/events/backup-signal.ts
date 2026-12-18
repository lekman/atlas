/**
 * The server's backup stopped being healthy, or works again. The server
 * reads the backup job's status file; health is open without a token, so
 * this signal carries no reason, path or error text, only a fixed `text`
 * the server builds.
 */
import { z } from "zod/v4";

import { Identifier } from "../model";

/**
 * `failing` opens a spell when the backup stops being healthy; `cleared`
 * closes it, with the same key, once the backup is healthy again. It names
 * no client and no record.
 */
export const BackupSignalEvent = z.object({
  type: z.literal("signal"),
  source: z.literal("atlas"),
  /** One key per spell: `atlas:backup:` and when the spell began. */
  key: z.string().min(1).max(512),
  kind: z.literal("backup"),
  event: z.enum(["failing", "cleared"]),
  client: z.null(),
  /** Always empty: the backup is no record on the map. */
  recordIds: z.array(Identifier).max(0),
  /** When the server saw the change, ISO 8601. */
  at: z.iso.datetime(),
  text: z.string().min(1),
});
/** The backup failing, or working again. */
export type BackupSignalEvent = z.infer<typeof BackupSignalEvent>;
