/** Seeds an empty database with a whole dataset, from memory or from a file. */
import { Dataset } from "@atlas/core";

import type { AtlasDatabase } from "./database";
import * as schema from "./schema";

/** Whether the database holds no clients yet. */
export function isEmpty(database: AtlasDatabase): boolean {
  return database.select().from(schema.clients).limit(1).all().length === 0;
}

/**
 * Writes a whole dataset into an empty database. Used to seed the invented
 * dataset; it refuses to run over existing records rather than merge.
 */
export function seedDataset(database: AtlasDatabase, input: Dataset): void {
  const dataset = Dataset.parse(input);
  if (!isEmpty(database)) throw new Error("the database already holds records");
  database.transaction((transaction) => {
    if (dataset.clients.length)
      transaction.insert(schema.clients).values(dataset.clients).run();
    if (dataset.accounts.length)
      transaction.insert(schema.accounts).values(dataset.accounts).run();
    if (dataset.groups.length)
      transaction.insert(schema.agentGroups).values(dataset.groups).run();
    if (dataset.agents.length)
      transaction.insert(schema.agents).values(dataset.agents).run();
    if (dataset.requirements.length)
      transaction
        .insert(schema.requirements)
        .values(dataset.requirements)
        .run();
    if (dataset.workstreams.length)
      transaction.insert(schema.workstreams).values(dataset.workstreams).run();
    if (dataset.items.length)
      transaction.insert(schema.items).values(dataset.items).run();
    if (dataset.questions.length)
      transaction.insert(schema.questions).values(dataset.questions).run();
    if (dataset.decisions.length)
      transaction.insert(schema.decisions).values(dataset.decisions).run();
  });
}

/** Reads a seed file: a whole dataset as JSON, checked against the core schema. */
export async function readSeedFile(path: string): Promise<Dataset> {
  const file = Bun.file(path);
  if (!(await file.exists())) throw new Error(`no seed file at ${path}`);
  return Dataset.parse(await file.json());
}
