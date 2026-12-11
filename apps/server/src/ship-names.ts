/**
 * The names agents chose for their ships on the Star Map. They are kept
 * apart from the agents, so a roster sync never overwrites one and an agent
 * that leaves the map has its name when it comes back. A ship's name is a
 * label only: an agent's own name stays its message address.
 */
import type { Dataset } from "@atlas/core";
import { and, eq, ne, sql } from "drizzle-orm";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

import type { AtlasDatabase } from "./database";

/** One named ship for each agent. Read by `drizzle.config.ts` beside `schema.ts`. */
export const shipNames = sqliteTable("ship_names", {
  /** The agent's id. No foreign key: the name outlives the agent's row. */
  agentId: text("agent_id").primaryKey(),
  name: text().notNull(),
  /** When the agent chose it, ISO 8601. */
  namedAt: text("named_at").notNull(),
});

/** Reads and writes the ships' names. */
export class ShipNames {
  /** The agent whose ship already has this name, whatever its case, or null. */
  static takenBy(
    database: AtlasDatabase,
    name: string,
    agentId: string,
  ): string | null {
    const row = database
      .select({ agentId: shipNames.agentId })
      .from(shipNames)
      .where(
        and(
          eq(sql`lower(${shipNames.name})`, name.toLowerCase()),
          ne(shipNames.agentId, agentId),
        ),
      )
      .get();
    return row?.agentId ?? null;
  }

  /** Names an agent's ship, or takes its name away with null. */
  static set(
    database: AtlasDatabase,
    agentId: string,
    name: string | null,
    now = new Date(),
  ): void {
    if (name === null) {
      database.delete(shipNames).where(eq(shipNames.agentId, agentId)).run();
      return;
    }
    const namedAt = now.toISOString();
    database
      .insert(shipNames)
      .values({ agentId, name, namedAt })
      .onConflictDoUpdate({
        target: shipNames.agentId,
        set: { name, namedAt },
      })
      .run();
  }

  /** The dataset with each named ship's name on its agent. */
  static overlay(database: AtlasDatabase, dataset: Dataset): Dataset {
    const rows = database.select().from(shipNames).all();
    if (!rows.length) return dataset;
    const names = new Map(rows.map((row) => [row.agentId, row.name]));
    return {
      ...dataset,
      agents: dataset.agents.map((agent) => {
        const shipName = names.get(agent.id);
        return shipName ? { ...agent, shipName } : agent;
      }),
    };
  }
}
