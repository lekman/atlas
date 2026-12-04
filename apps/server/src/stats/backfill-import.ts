import { z } from "zod/v4";

import { businessValues, efforts } from "@atlas/core";

import type { BackfillRow } from "./backfill-store";

/** One line of a backfill file: a finished task, with no title. */
const BackfillLine = z
  .object({
    date: z.iso.date(),
    clientId: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]*$/)
      .max(128),
    effort: z.enum(efforts).nullable(),
    value: z.enum(businessValues).nullable(),
    estimated: z.boolean(),
  })
  .strict();

/** The rows a backfill file holds, and how many lines were skipped. */
export interface BackfillParse {
  rows: BackfillRow[];
  skipped: number;
}

/** Reads a backfill file: one JSON line for each finished task. */
export class BackfillImport {
  /**
   * The good lines as rows. A line that is not JSON or does not match the
   * shape is counted and skipped; blank lines are ignored.
   */
  static parse(text: string): BackfillParse {
    const rows: BackfillRow[] = [];
    let skipped = 0;
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      let body: unknown;
      try {
        body = JSON.parse(line);
      } catch {
        skipped += 1;
        continue;
      }
      const read = BackfillLine.safeParse(body);
      if (!read.success) {
        skipped += 1;
        continue;
      }
      rows.push({
        date: read.data.date,
        clientId: read.data.clientId,
        effort: read.data.effort,
        businessValue: read.data.value,
        estimated: read.data.estimated ? 1 : 0,
      });
    }
    return { rows, skipped };
  }
}
