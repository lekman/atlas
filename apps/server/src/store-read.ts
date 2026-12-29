/**
 * Reads the dataset from SQLite, as one set of records or together with the
 * last event it includes.
 */
import { Dataset } from "@atlas/core";
import { desc } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import * as schema from "./schema";

/** A row with its empty columns left out, so optional fields read as absent. */
function present<Row extends Record<string, unknown>>(row: Row) {
  return Object.fromEntries(
    Object.entries(row).filter(([, value]) => value !== null),
  );
}

/**
 * A change laid over the dataset as SQLite holds it before anyone reads it,
 * such as the task database's clients and tasks (see `task-source.ts`).
 */
export type Overlay = (dataset: Dataset) => Dataset;

/** The whole dataset, checked against the core schema, with `overlay` laid over it. */
export function readDataset(
  database: AtlasDatabase,
  overlay?: Overlay,
): Dataset {
  const dataset = Dataset.parse({
    clients: database.select().from(schema.clients).all().map(present),
    accounts: database.select().from(schema.accounts).all().map(present),
    groups: database.select().from(schema.agentGroups).all().map(present),
    agents: database.select().from(schema.agents).all().map(present),
    requirements: database
      .select()
      .from(schema.requirements)
      .all()
      .map(present),
    workstreams: database.select().from(schema.workstreams).all().map(present),
    items: database.select().from(schema.items).all().map(present),
    questions: database.select().from(schema.questions).all().map(present),
    decisions: database.select().from(schema.decisions).all().map(present),
  });
  return overlay ? overlay(dataset) : dataset;
}

/** The dataset and the last event it includes, read in one transaction. */
export function readSnapshot(
  database: AtlasDatabase,
  overlay?: Overlay,
): {
  dataset: Dataset;
  sequence: number;
} {
  return database.transaction((transaction) => {
    const last = transaction
      .select({ sequence: schema.events.sequence })
      .from(schema.events)
      .orderBy(desc(schema.events.sequence))
      .limit(1)
      .get();
    return {
      dataset: readDataset(transaction as unknown as AtlasDatabase, overlay),
      sequence: last?.sequence ?? 0,
    };
  });
}
