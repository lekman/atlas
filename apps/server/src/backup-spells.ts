/**
 * The backup's open spell, read back from the event log. The log already
 * holds every backup signal, so a restart finds a spell it opened before
 * and neither raises it again nor misses its end.
 */
import { BackupSignalEvent } from "@atlas/core";
import { and, desc, eq, sql } from "drizzle-orm";

import type { OpenBackupSpell } from "./backup-alert";
import type { AtlasDatabase } from "./database";
import * as schema from "./schema";

/** Reads the backup's spells from the event log. */
export class BackupSpells {
  /** The spell the last backup signal left open, or null when it closed one or there is none. */
  static open(database: AtlasDatabase): OpenBackupSpell | null {
    const row = database
      .select({ event: schema.events.event })
      .from(schema.events)
      .where(
        and(
          eq(schema.events.type, "signal"),
          sql`json_extract(${schema.events.event}, '$.kind') = 'backup'`,
        ),
      )
      .orderBy(desc(schema.events.sequence))
      .limit(1)
      .get();
    const last = BackupSignalEvent.safeParse(row?.event);
    if (!last.success || last.data.event !== "failing") return null;
    return { key: last.data.key, since: last.data.at };
  }
}
