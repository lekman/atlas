import type { Dataset } from "@atlas/core";

import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { isEmpty, readSeedFile, seedDataset } from "../store";

/** Fills an empty database from the configured seed. */
export class SeedStartup {
  /**
   * Writes the invented dataset, or a seed file's dataset, into an empty
   * database, and says what it wrote. A database with records is left as it is.
   */
  static async run(
    configuration: Configuration,
    database: AtlasDatabase,
    invented: Dataset,
    log: (line: string) => void = console.log,
  ): Promise<void> {
    if (!isEmpty(database)) return;
    const { seed } = configuration;
    if (seed.kind === "none") {
      log(
        "the database is empty; set ATLAS_SEED to fixtures or to a seed file",
      );
      return;
    }
    const dataset =
      seed.kind === "fixtures" ? invented : await readSeedFile(seed.path);
    seedDataset(database, dataset);
    log(
      `seeded from ${seed.kind}: ${dataset.clients.length} clients, ${dataset.agents.length} agents, ${dataset.items.length} items`,
    );
  }
}
